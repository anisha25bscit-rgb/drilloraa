import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Filter,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Search,
  Siren,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Incident, IncidentStatus, IncidentType, Severity } from '../types';
import {
  INCIDENT_STATUS_STYLES,
  INCIDENT_TYPES,
  SEVERITY_STYLES,
  cn,
  formatDateTime,
  formatNumber,
  isManagerRole,
  timeAgo,
} from '../lib/format';
import { ZONE_OPTIONS } from '../data/guides';
import { IncidentStatusBadge, IncidentTypeIcon, SeverityBadge } from '../components/domain/Badges';
import { ConfirmDialog, Drawer, Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, PageHeader, Skeleton, Spinner } from '../components/ui/Primitives';

const SEVERITIES: Severity[] = ['Critical', 'High', 'Moderate', 'Low'];
const STATUSES: IncidentStatus[] = ['Active', 'Monitoring', 'Contained', 'Resolved'];

interface ReportForm {
  title: string;
  type: IncidentType;
  severity: Severity;
  status: IncidentStatus;
  zone: string;
  customZone: string;
  location: string;
  description: string;
  affectedPeople: string;
}

const EMPTY_FORM: ReportForm = {
  title: '',
  type: 'Flood',
  severity: 'High',
  status: 'Active',
  zone: ZONE_OPTIONS[0],
  customZone: '',
  location: '',
  description: '',
  affectedPeople: '',
};

export function IncidentsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const isManager = isManagerRole(user?.role);

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<'All' | Severity>('All');
  const [status, setStatus] = useState<'All' | IncidentStatus>('All');
  const [type, setType] = useState<'All' | IncidentType>('All');

  const wantsNewReport = searchParams.get('new') === '1';
  const [reportOpen, setReportOpen] = useState(wantsNewReport);
  const [form, setForm] = useState<ReportForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<IncidentStatus>('Active');
  const [editSeverity, setEditSeverity] = useState<Severity>('Moderate');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Incident | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await api.get<{ incidents: Incident[] }>('/incidents');
      setIncidents(data.incidents);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!wantsNewReport) return;
    setForm({ ...EMPTY_FORM, zone: ZONE_OPTIONS[0] });
    setFormError(null);
    setReportOpen(true);
  }, [wantsNewReport]);

  const selected = useMemo(() => incidents.find((item) => item.id === selectedId) || null, [incidents, selectedId]);

  const stats = useMemo(
    () => ({
      active: incidents.filter((item) => item.status === 'Active').length,
      critical: incidents.filter((item) => item.severity === 'Critical' && item.status !== 'Resolved').length,
      monitoring: incidents.filter((item) => item.status === 'Monitoring').length,
      resolved: incidents.filter((item) => item.status === 'Resolved').length,
    }),
    [incidents]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incidents.filter((incident) => {
      if (severity !== 'All' && incident.severity !== severity) return false;
      if (status !== 'All' && incident.status !== status) return false;
      if (type !== 'All' && incident.type !== type) return false;
      if (!q) return true;
      return [incident.title, incident.zone, incident.location, incident.description, incident.type, incident.reportedByName]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [incidents, query, severity, status, type]);

  const hasFilters = query.trim() !== '' || severity !== 'All' || status !== 'All' || type !== 'All';

  const clearFilters = () => {
    setQuery('');
    setSeverity('All');
    setStatus('All');
    setType('All');
  };

  const openReport = () => {
    setForm({ ...EMPTY_FORM, zone: ZONE_OPTIONS[0] });
    setFormError(null);
    setReportOpen(true);
  };

  const closeReport = () => {
    if (submitting) return;
    setReportOpen(false);
    setFormError(null);
    if (searchParams.get('new')) {
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  };

  const openIncident = (incident: Incident) => {
    setSelectedId(incident.id);
    setEditStatus(incident.status);
    setEditSeverity(incident.severity);
  };

  const closeIncident = () => {
    if (saving || deleting) return;
    setSelectedId(null);
  };

  const updateField = <K extends keyof ReportForm>(key: K, value: ReportForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const zone = form.zone === 'Other' ? form.customZone.trim() : form.zone;
    if (form.title.trim().length < 4) return setFormError('Please give the incident a clear title (at least 4 characters).');
    if (!zone) return setFormError('Please choose or enter the zone where this is happening.');
    if (form.location.trim().length < 2) return setFormError('Please add a landmark or street for the location.');

    setSubmitting(true);
    try {
      const data = await api.post<{ incident: Incident }>('/incidents', {
        title: form.title.trim(),
        type: form.type,
        severity: form.severity,
        status: isManager ? form.status : 'Active',
        zone,
        location: form.location.trim(),
        description: form.description.trim(),
        affectedPeople: Number(form.affectedPeople) || 0,
      });
      setIncidents((prev) => [data.incident, ...prev]);
      toast('Incident reported. Responders have been alerted.');
      closeReport();
      setForm(EMPTY_FORM);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveIncident = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const data = await api.patch<{ incident: Incident }>(`/incidents/${selected.id}`, {
        status: editStatus,
        severity: editSeverity,
      });
      setIncidents((prev) => prev.map((item) => (item.id === selected.id ? data.incident : item)));
      toast(
        editStatus === 'Resolved' && selected.status !== 'Resolved'
          ? 'Incident resolved. Assigned teams have been released.'
          : 'Incident updated successfully.'
      );
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/incidents/${deleteTarget.id}`);
      setIncidents((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      toast('Incident removed from the board.');
      setDeleteTarget(null);
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Emergency response"
        title="Incident board"
        subtitle="Report emergencies, follow live response status and coordinate teams from one shared control room."
        actions={
          <>
            <button
              type="button"
              onClick={() => void load(true)}
              className="dr-btn-secondary !px-3.5"
              disabled={refreshing}
              aria-label="Refresh incidents"
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button type="button" onClick={openReport} className="dr-btn-primary">
              <Plus className="h-4 w-4" /> Report incident
            </button>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Active incidents" value={stats.active} hint="Awaiting response right now" icon={Siren} tile="bg-rose-50 text-rose-600" />
        <SummaryTile label="Critical severity" value={stats.critical} hint="Need immediate coordination" icon={AlertTriangle} tile="bg-orange-50 text-orange-600" />
        <SummaryTile label="Under monitoring" value={stats.monitoring} hint="Being watched by responders" icon={Clock} tile="bg-amber-50 text-amber-600" />
        <SummaryTile label="Resolved" value={stats.resolved} hint="Closed after response" icon={CheckCircle2} tile="bg-aqua-50 text-aqua-700" />
      </section>

      <section className="dr-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="dr-input !pl-11"
              placeholder="Search by title, zone, landmark or reporter…"
              aria-label="Search incidents"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as 'All' | IncidentStatus)}
              className="dr-input !w-auto !py-2.5 !text-xs"
              aria-label="Filter by status"
            >
              <option value="All">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as 'All' | IncidentType)}
              className="dr-input !w-auto !py-2.5 !text-xs"
              aria-label="Filter by type"
            >
              <option value="All">All types</option>
              {INCIDENT_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="dr-btn-ghost !py-2 !text-xs">
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
            <Filter className="h-3.5 w-3.5" /> Severity
          </span>
          {(['All', ...SEVERITIES] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setSeverity(item)}
              className={cn('dr-chip !px-3 !py-1.5 !text-[11px]', severity === item && 'dr-chip-active')}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="dr-card p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="mt-4 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-5/6" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} className="mt-2" />
      ) : filtered.length === 0 ? (
        <div className="dr-card">
          <EmptyState
            variant={hasFilters ? 'search' : 'box'}
            title={hasFilters ? 'No incidents match these filters' : 'No incidents reported'}
            description={
              hasFilters
                ? 'Try clearing a filter or searching for a different zone or landmark.'
                : 'When an emergency is reported in your community, it will appear here instantly.'
            }
            action={
              hasFilters ? (
                <button type="button" onClick={clearFilters} className="dr-btn-secondary">
                  Clear all filters
                </button>
              ) : (
                <button type="button" onClick={openReport} className="dr-btn-primary">
                  <Plus className="h-4 w-4" /> Report an incident
                </button>
              )
            }
          />
        </div>
      ) : (
        <section className="grid gap-4 xl:grid-cols-2">
          {filtered.map((incident, index) => {
            const sev = SEVERITY_STYLES[incident.severity] || SEVERITY_STYLES.Moderate;
            const statusStyle = INCIDENT_STATUS_STYLES[incident.status] || INCIDENT_STATUS_STYLES.Active;
            return (
              <button
                key={incident.id}
                type="button"
                onClick={() => openIncident(incident)}
                className="dr-card dr-card-hover group relative overflow-hidden p-5 text-left animate-fade-up"
                style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
              >
                <span className={cn('absolute inset-y-0 left-0 w-1', sev.dot)} aria-hidden="true" />
                <div className="flex items-start gap-4">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105"
                    style={{ backgroundColor: `${sev.hex}16`, color: sev.hex }}
                  >
                    <IncidentTypeIcon type={incident.type} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={incident.severity} />
                      <IncidentStatusBadge status={incident.status} />
                      <span className="text-[11px] font-bold text-slate-400">{incident.type}</span>
                    </div>
                    <h3 className="mt-2 text-[15px] font-extrabold leading-snug text-navy-900 group-hover:text-ocean-700">
                      {incident.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
                      {incident.description || 'No additional description provided.'}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-aqua-600" /> {incident.zone}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-ocean-500" /> {formatNumber(incident.affectedPeople)} affected
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" /> {timeAgo(incident.createdAt)}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-ocean-600" />
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-400">
                  <span className={cn('inline-flex items-center gap-1.5 font-bold', statusStyle.dot.replace('bg-', 'text-'))}>
                    {incident.assignedTeams.length > 0
                      ? `${incident.assignedTeams.length} team${incident.assignedTeams.length === 1 ? '' : 's'} assigned`
                      : 'No teams assigned yet'}
                  </span>
                  <span>Reported by {incident.reportedByName}</span>
                </div>
              </button>
            );
          })}
        </section>
      )}

      <Modal
        open={reportOpen}
        onClose={closeReport}
        title="Report an incident"
        description="Share clear, verified details so responders can act quickly. Community reports start as Active."
        headerIcon={<Siren className="h-5 w-5" />}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="dr-label" htmlFor="incident-title">
              Incident title
            </label>
            <input
              id="incident-title"
              className="dr-input"
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
              placeholder="e.g. Waterlogging near Velachery bus depot"
              maxLength={140}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="dr-label" htmlFor="incident-type">
                Emergency type
              </label>
              <select
                id="incident-type"
                className="dr-input"
                value={form.type}
                onChange={(event) => updateField('type', event.target.value as IncidentType)}
              >
                {INCIDENT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="dr-label" htmlFor="incident-severity">
                Severity
              </label>
              <select
                id="incident-severity"
                className="dr-input"
                value={form.severity}
                onChange={(event) => updateField('severity', event.target.value as Severity)}
              >
                {SEVERITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="dr-label" htmlFor="incident-affected">
                People affected
              </label>
              <input
                id="incident-affected"
                type="number"
                min={0}
                className="dr-input"
                value={form.affectedPeople}
                onChange={(event) => updateField('affectedPeople', event.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dr-label" htmlFor="incident-zone">
                Zone
              </label>
              <select
                id="incident-zone"
                className="dr-input"
                value={form.zone}
                onChange={(event) => updateField('zone', event.target.value)}
              >
                {ZONE_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {form.zone === 'Other' && (
                <input
                  className="dr-input mt-2"
                  value={form.customZone}
                  onChange={(event) => updateField('customZone', event.target.value)}
                  placeholder="Enter zone or locality name"
                  maxLength={80}
                />
              )}
            </div>
            <div>
              <label className="dr-label" htmlFor="incident-location">
                Landmark / street
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="incident-location"
                  className="dr-input !pl-11"
                  value={form.location}
                  onChange={(event) => updateField('location', event.target.value)}
                  placeholder="Near the bus depot, main road"
                  maxLength={180}
                />
              </div>
            </div>
          </div>

          {isManager && (
            <div>
              <label className="dr-label" htmlFor="incident-status">
                Initial status
              </label>
              <select
                id="incident-status"
                className="dr-input"
                value={form.status}
                onChange={(event) => updateField('status', event.target.value as IncidentStatus)}
              >
                {STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="dr-label" htmlFor="incident-description">
              What is happening? <span className="font-medium normal-case tracking-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="incident-description"
              className="dr-input min-h-[104px] resize-y"
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Describe the situation, access routes, immediate needs and any safety risks."
              maxLength={1200}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeReport} className="dr-btn-secondary" disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="dr-btn-primary" disabled={submitting}>
              {submitting ? <Spinner className="h-4 w-4" /> : <Siren className="h-4 w-4" />}
              {submitting ? 'Sending alert…' : 'Submit report'}
            </button>
          </div>
        </form>
      </Modal>

      <Drawer
        open={Boolean(selected)}
        onClose={closeIncident}
        width="lg"
        title={selected ? selected.title : ''}
        subtitle={selected ? `${selected.type} · ${selected.zone}` : undefined}
        footer={
          selected && isManager ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setDeleteTarget(selected)}
                className="dr-btn-ghost !justify-start !text-rose-600 hover:!bg-rose-50"
                disabled={saving}
              >
                <Trash2 className="h-4 w-4" /> Remove incident
              </button>
              <button type="button" onClick={() => void handleSaveIncident()} className="dr-btn-primary" disabled={saving}>
                {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                Save changes
              </button>
            </div>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={selected.severity} />
              <IncidentStatusBadge status={selected.status} />
              <span className="dr-badge bg-slate-100 text-slate-600">{selected.type}</span>
            </div>

            <div className="rounded-3xl border border-slate-100 bg-slate-50/70 p-4">
              <p className="text-sm leading-relaxed text-slate-600">
                {selected.description || 'No additional description was provided for this incident.'}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <InfoTile icon={MapPin} label="Location" value={selected.location} />
              <InfoTile icon={Users} label="People affected" value={formatNumber(selected.affectedPeople)} />
              <InfoTile icon={Clock} label="Reported" value={formatDateTime(selected.createdAt)} />
              <InfoTile icon={RefreshCw} label="Last updated" value={timeAgo(selected.updatedAt)} />
            </div>

            <div className="rounded-2xl border border-slate-100 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">Reported by</p>
              <p className="mt-1 text-sm font-bold text-navy-900">{selected.reportedByName}</p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-navy-900">Assigned response teams</h3>
                <span className="rounded-full bg-ocean-50 px-2.5 py-1 text-[11px] font-bold text-ocean-700">
                  {selected.assignedTeams.length}
                </span>
              </div>
              {selected.assignedTeams.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-4 text-sm text-slate-500">
                  No teams assigned yet. Coordinators can dispatch a team from the Response Teams page.
                </p>
              ) : (
                <div className="space-y-2">
                  {selected.assignedTeams.map((team) => (
                    <div key={team.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-navy-900">{team.name}</p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                          {team.type} · Led by {team.leader}
                        </p>
                      </div>
                      <span className="dr-badge bg-ocean-50 text-ocean-700">{team.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {isManager ? (
              <div className="rounded-3xl border border-ocean-100 bg-gradient-to-br from-ocean-50/70 to-aqua-50/50 p-4">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ocean-700">Coordinator controls</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Update the response stage and severity. Resolving an incident automatically releases assigned teams.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="dr-label" htmlFor="drawer-status">
                      Response status
                    </label>
                    <select
                      id="drawer-status"
                      className="dr-input !py-2.5"
                      value={editStatus}
                      onChange={(event) => setEditStatus(event.target.value as IncidentStatus)}
                    >
                      {STATUSES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="dr-label" htmlFor="drawer-severity">
                      Severity
                    </label>
                    <select
                      id="drawer-severity"
                      className="dr-input !py-2.5"
                      value={editSeverity}
                      onChange={(event) => setEditSeverity(event.target.value as Severity)}
                    >
                      {SEVERITIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
                Only coordinators and admins can change incident status, severity or team assignments. You can still
                report new updates at any time.
              </p>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this incident?"
        message={
          deleteTarget
            ? `"${deleteTarget.title}" will be permanently removed and any assigned teams will be released. This cannot be undone.`
            : ''
        }
        confirmLabel="Remove incident"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />
    </div>
  );
}

function SummaryTile({
  label,
  value,
  hint,
  icon: Icon,
  tile,
}: {
  label: string;
  value: number;
  hint: string;
  icon: typeof Siren;
  tile: string;
}) {
  return (
    <div className="dr-card flex items-center gap-4 p-5 animate-fade-up">
      <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', tile)}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold leading-none tracking-tight text-navy-900">{value}</p>
        <p className="mt-1.5 text-[13px] font-bold text-slate-700">{label}</p>
        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400">{hint}</p>
      </div>
    </div>
  );
}

function InfoTile({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 p-3.5">
      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">
        <Icon className="h-3.5 w-3.5 text-aqua-600" /> {label}
      </p>
      <p className="mt-1.5 break-words text-sm font-semibold text-slate-700">{value}</p>
    </div>
  );
}
