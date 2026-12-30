import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Flame,
  HeartHandshake,
  HeartPulse,
  LifeBuoy,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Truck,
  UsersRound,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Incident, Team, TeamStatus, TeamType } from '../types';
import {
  SEVERITY_STYLES,
  TEAM_STATUS_STYLES,
  TEAM_TYPE_ACCENTS,
  cn,
  formatNumber,
  isManagerRole,
} from '../lib/format';
import { TeamStatusBadge, IncidentTypeIcon } from '../components/domain/Badges';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, PageHeader, Skeleton, Spinner } from '../components/ui/Primitives';

const TEAM_TYPES: TeamType[] = ['Rescue', 'Medical', 'Fire & Hazard', 'Engineering', 'Logistics', 'Volunteer'];
const TEAM_STATUSES: TeamStatus[] = ['Available', 'Deployed', 'Standby', 'Off Duty'];
const EDITABLE_STATUSES: TeamStatus[] = ['Available', 'Standby', 'Off Duty'];

const TEAM_TYPE_ICONS: Record<TeamType, LucideIcon> = {
  Rescue: LifeBuoy,
  Medical: HeartPulse,
  'Fire & Hazard': Flame,
  Engineering: Wrench,
  Logistics: Truck,
  Volunteer: HeartHandshake,
};

interface TeamForm {
  name: string;
  type: TeamType;
  status: TeamStatus;
  leader: string;
  members: string;
  base: string;
  contact: string;
  skills: string;
}

const EMPTY_FORM: TeamForm = {
  name: '',
  type: 'Rescue',
  status: 'Available',
  leader: '',
  members: '8',
  base: 'Central Command',
  contact: '',
  skills: '',
};

export function TeamsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isManager = isManagerRole(user?.role);

  const [teams, setTeams] = useState<Team[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TeamStatus>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | TeamType>('All');

  const [dispatchTeam, setDispatchTeam] = useState<Team | null>(null);
  const [dispatchIncidentId, setDispatchIncidentId] = useState('');
  const [dispatching, setDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [recallingId, setRecallingId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Team | null>(null);
  const [form, setForm] = useState<TeamForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Team | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [teamData, incidentData] = await Promise.all([
        api.get<{ teams: Team[] }>('/teams'),
        api.get<{ incidents: Incident[] }>('/incidents'),
      ]);
      setTeams(teamData.teams);
      setIncidents(incidentData.incidents);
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

  const openIncidents = useMemo(
    () =>
      incidents
        .filter((incident) => incident.status !== 'Resolved')
        .sort((a, b) => {
          const weight = { Critical: 0, High: 1, Moderate: 2, Low: 3 } as const;
          return weight[a.severity] - weight[b.severity] || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }),
    [incidents]
  );

  const stats = useMemo(
    () => ({
      total: teams.length,
      available: teams.filter((team) => team.status === 'Available').length,
      deployed: teams.filter((team) => team.status === 'Deployed').length,
      personnel: teams.reduce((sum, team) => sum + team.members, 0),
      standby: teams.filter((team) => team.status === 'Standby').length,
    }),
    [teams]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teams.filter((team) => {
      if (statusFilter !== 'All' && team.status !== statusFilter) return false;
      if (typeFilter !== 'All' && team.type !== typeFilter) return false;
      if (!q) return true;
      return [team.name, team.type, team.leader, team.base, team.contact, team.skills.join(' '), team.assignedIncident?.title || '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [teams, query, statusFilter, typeFilter]);

  const hasFilters = query.trim() !== '' || statusFilter !== 'All' || typeFilter !== 'All';

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setTypeFilter('All');
  };

  const openDispatch = (team: Team) => {
    setDispatchTeam(team);
    setDispatchIncidentId(openIncidents[0]?.id || '');
    setDispatchError(null);
  };

  const closeDispatch = () => {
    if (dispatching) return;
    setDispatchTeam(null);
    setDispatchError(null);
  };

  const handleDispatch = async (event: FormEvent) => {
    event.preventDefault();
    if (!dispatchTeam) return;
    if (!dispatchIncidentId) return setDispatchError('Choose an incident to dispatch this team to.');

    setDispatching(true);
    setDispatchError(null);
    try {
      const data = await api.post<{ team: Team }>(`/teams/${dispatchTeam.id}/dispatch`, {
        incidentId: dispatchIncidentId,
      });
      setTeams((prev) => prev.map((team) => (team.id === dispatchTeam.id ? data.team : team)));
      toast(`${data.team.name} dispatched to ${data.team.assignedIncident?.title || 'the incident'}.`);
      setDispatchTeam(null);
    } catch (err) {
      setDispatchError(getErrorMessage(err));
    } finally {
      setDispatching(false);
    }
  };

  const handleRecall = async (team: Team) => {
    setRecallingId(team.id);
    try {
      const data = await api.post<{ team: Team }>(`/teams/${team.id}/recall`);
      setTeams((prev) => prev.map((item) => (item.id === team.id ? data.team : item)));
      toast(`${data.team.name} recalled and marked Available.`);
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setRecallingId(null);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (team: Team) => {
    setEditing(team);
    setForm({
      name: team.name,
      type: team.type,
      status: team.status === 'Deployed' ? 'Available' : team.status,
      leader: team.leader,
      members: String(team.members),
      base: team.base,
      contact: team.contact,
      skills: team.skills.join(', '),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setFormError(null);
  };

  const updateField = <K extends keyof TeamForm>(key: K, value: TeamForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const members = Math.round(Number(form.members));
    if (form.name.trim().length < 3) return setFormError('Team name must be at least 3 characters long.');
    if (form.leader.trim().length < 2) return setFormError('Please enter the team leader’s name.');
    if (!Number.isFinite(members) || members < 1) return setFormError('Team size must be at least 1 member.');
    if (form.base.trim().length < 2) return setFormError('Please add a base location for this team.');

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      type: form.type,
      leader: form.leader.trim(),
      members,
      base: form.base.trim(),
      contact: form.contact.trim(),
      skills: form.skills
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    };
    const isCurrentlyDeployed = editing?.status === 'Deployed';
    if (!isCurrentlyDeployed) payload.status = form.status;

    setSaving(true);
    try {
      if (editing) {
        const data = await api.patch<{ team: Team }>(`/teams/${editing.id}`, payload);
        setTeams((prev) => prev.map((item) => (item.id === editing.id ? data.team : item)));
        toast(`${data.team.name} updated.`);
      } else {
        const data = await api.post<{ team: Team }>('/teams', payload);
        setTeams((prev) => [...prev, data.team]);
        toast(`${data.team.name} added to the response roster.`);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/teams/${deleteTarget.id}`);
      setTeams((prev) => prev.filter((team) => team.id !== deleteTarget.id));
      toast('Team removed from the response roster.');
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
        eyebrow="Field operations"
        title="Response teams"
        subtitle="See who is available, dispatch crews to active incidents and recall teams as the situation stabilises."
        actions={
          <>
            <button
              type="button"
              onClick={() => void load(true)}
              className="dr-btn-secondary !px-3.5"
              disabled={refreshing}
              aria-label="Refresh teams"
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {isManager && (
              <button type="button" onClick={openCreate} className="dr-btn-primary">
                <Plus className="h-4 w-4" /> Add team
              </button>
            )}
          </>
        }
      />

      <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#07162e] via-[#0c2a5c] to-[#0c4c60] p-6 text-white shadow-lift animate-fade-up sm:p-7">
        <div className="grid-pattern-light pointer-events-none absolute inset-0 opacity-50" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-aqua-400/25 blur-3xl" />
        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-aqua-300/30 bg-aqua-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-aqua-200">
              <Radio className="h-3.5 w-3.5" /> Live roster
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-[28px]">
              {stats.available} teams ready to move, {stats.deployed} on active duty
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ocean-100/80">
              Rescue, medical, engineering and volunteer crews working together across Chennai. Dispatch a team from
              its card when an incident needs extra hands.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-3 rounded-3xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
            <div>
              <p className="text-2xl font-extrabold">{stats.total}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ocean-100/65">Teams</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold">{stats.available}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ocean-100/65">Ready</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold">{stats.deployed}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ocean-100/65">Deployed</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold">{formatNumber(stats.personnel)}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ocean-100/65">People</p>
            </div>
          </div>
        </div>
      </section>

      <section className="dr-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="dr-input !pl-11"
              placeholder="Search teams by name, leader, base or skill…"
              aria-label="Search teams"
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
            {(['All', ...TEAM_STATUSES] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setStatusFilter(item)}
                className={cn('dr-chip !px-3 !py-1.5 !text-[11px]', statusFilter === item && 'dr-chip-active')}
              >
                {item}
              </button>
            ))}
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as 'All' | TeamType)}
              className="dr-input !w-auto !py-2.5 !text-xs"
              aria-label="Filter by team type"
            >
              <option value="All">All team types</option>
              {TEAM_TYPES.map((item) => (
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
      </section>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="dr-card p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <Skeleton className="mt-5 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-4/5" />
              <Skeleton className="mt-5 h-10 w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <div className="dr-card">
          <EmptyState
            variant="search"
            title={hasFilters ? 'No teams match these filters' : 'No response teams yet'}
            description={
              hasFilters
                ? 'Try another status, team type or search term.'
                : 'Add rescue, medical and volunteer crews so coordinators can dispatch them during emergencies.'
            }
            action={
              hasFilters ? (
                <button type="button" onClick={clearFilters} className="dr-btn-secondary">
                  Clear all filters
                </button>
              ) : isManager ? (
                <button type="button" onClick={openCreate} className="dr-btn-primary">
                  <Plus className="h-4 w-4" /> Add the first team
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((team, index) => {
            const meta = TEAM_TYPE_ACCENTS[team.type] || TEAM_TYPE_ACCENTS.Rescue;
            const Icon = TEAM_TYPE_ICONS[team.type] || LifeBuoy;
            const statusStyle = TEAM_STATUS_STYLES[team.status] || TEAM_STATUS_STYLES['Off Duty'];
            const busy = recallingId === team.id;
            return (
              <article
                key={team.id}
                className="dr-card dr-card-hover flex min-w-0 flex-col overflow-hidden animate-fade-up"
                style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
              >
                <div className={cn('h-1.5 w-full bg-gradient-to-r', statusStyle.accent)} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start gap-3.5">
                    <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', meta.tile)}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <TeamStatusBadge status={team.status} />
                        <span className="text-[11px] font-bold text-slate-400">{team.type}</span>
                      </div>
                      <h3 className="mt-2 text-[15px] font-extrabold leading-snug text-navy-900">{team.name}</h3>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                        <ShieldCheck className="h-3.5 w-3.5 text-ocean-500" /> Led by {team.leader}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-slate-50/80 px-3.5 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Team size</p>
                      <p className="mt-0.5 text-base font-extrabold text-navy-900">
                        {team.members} <span className="text-[11px] font-semibold text-slate-400">members</span>
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50/80 px-3.5 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Base</p>
                      <p className="mt-0.5 truncate text-sm font-extrabold text-navy-900">{team.base}</p>
                    </div>
                  </div>

                  {team.skills.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {team.skills.slice(0, 3).map((skill) => (
                        <span key={skill} className="rounded-full bg-ocean-50 px-2.5 py-1 text-[10.5px] font-bold text-ocean-700">
                          {skill}
                        </span>
                      ))}
                      {team.skills.length > 3 && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-500">
                          +{team.skills.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {team.assignedIncident ? (
                    <div className="mt-4 rounded-2xl border border-ocean-100 bg-ocean-50/60 p-3.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ocean-700">Assigned incident</p>
                      <div className="mt-1.5 flex items-start gap-2.5">
                        <span
                          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: `${(SEVERITY_STYLES[team.assignedIncident.severity] || SEVERITY_STYLES.Moderate).hex}18`,
                            color: (SEVERITY_STYLES[team.assignedIncident.severity] || SEVERITY_STYLES.Moderate).hex,
                          }}
                        >
                          <IncidentTypeIcon type={team.assignedIncident.type} className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold leading-snug text-navy-900">{team.assignedIncident.title}</p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                            <MapPin className="h-3 w-3 text-aqua-600" /> {team.assignedIncident.zone} · {team.assignedIncident.status}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-2xl border border-dashed border-slate-200 p-3.5 text-center text-xs font-semibold text-slate-400">
                      {team.status === 'Off Duty' ? 'Off duty — set to Available or Standby to dispatch' : 'Not assigned to an incident'}
                    </div>
                  )}

                  <div className="mt-4 flex flex-1 flex-col justify-end">
                    <div className="mb-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      {team.contact ? (
                        <a href={`tel:${team.contact}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-ocean-700 hover:text-ocean-900">
                          <Phone className="h-3.5 w-3.5" /> {team.contact}
                        </a>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">No contact saved</span>
                      )}
                      {team.status === 'Deployed' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-70" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-rose-500" />
                          </span>
                          On duty
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {team.status === 'Deployed' ? (
                        isManager ? (
                          <button
                            type="button"
                            onClick={() => void handleRecall(team)}
                            disabled={busy}
                            className="dr-btn-secondary !flex-1 !px-3 !py-2.5 !text-xs"
                          >
                            {busy ? <Spinner className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />} Recall team
                          </button>
                        ) : (
                          <span className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-ocean-50 px-3 py-2.5 text-xs font-bold text-ocean-700">
                            <ShieldCheck className="h-3.5 w-3.5" /> Responding in the field
                          </span>
                        )
                      ) : isManager ? (
                        <button
                          type="button"
                          onClick={() => openDispatch(team)}
                          disabled={team.status === 'Off Duty' || openIncidents.length === 0}
                          className="dr-btn-primary !flex-1 !px-3 !py-2.5 !text-xs"
                          title={
                            team.status === 'Off Duty'
                              ? 'Set team to Available or Standby before dispatching'
                              : openIncidents.length === 0
                              ? 'No unresolved incidents to dispatch to'
                              : undefined
                          }
                        >
                          <Send className="h-3.5 w-3.5" /> Dispatch
                        </button>
                      ) : (
                        <span className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-aqua-50 px-3 py-2.5 text-xs font-bold text-aqua-700">
                          <Check className="h-3.5 w-3.5" /> Ready for deployment
                        </span>
                      )}
                      {isManager && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(team)}
                            className="dr-icon-btn border border-slate-200"
                            aria-label={`Edit ${team.name}`}
                            title="Edit team"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(team)}
                            className="dr-icon-btn border border-slate-200 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Delete ${team.name}`}
                            title="Delete team"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <Modal
        open={Boolean(dispatchTeam)}
        onClose={closeDispatch}
        title={dispatchTeam ? `Dispatch ${dispatchTeam.name}` : 'Dispatch team'}
        description="Choose an unresolved incident. The team will be marked Deployed and linked to that incident."
        headerIcon={<Send className="h-5 w-5" />}
        size="md"
      >
        {dispatchTeam && (
          <form onSubmit={handleDispatch} className="space-y-4">
            {dispatchError && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{dispatchError}</span>
              </div>
            )}

            {openIncidents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm font-medium text-slate-500">
                There are no unresolved incidents right now. This team stays ready for the next call.
              </div>
            ) : (
              <div className="space-y-2">
                {openIncidents.map((incident) => {
                  const sev = SEVERITY_STYLES[incident.severity] || SEVERITY_STYLES.Moderate;
                  const selected = dispatchIncidentId === incident.id;
                  return (
                    <label
                      key={incident.id}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition',
                        selected ? 'border-ocean-400 bg-ocean-50/60 ring-4 ring-ocean-500/10' : 'border-slate-200 hover:border-ocean-200 hover:bg-slate-50'
                      )}
                    >
                      <input
                        type="radio"
                        name="dispatch-incident"
                        value={incident.id}
                        checked={selected}
                        onChange={() => setDispatchIncidentId(incident.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-ocean-600"
                      />
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: `${sev.hex}16`, color: sev.hex }}
                      >
                        <IncidentTypeIcon type={incident.type} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-extrabold leading-snug text-navy-900">{incident.title}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                          <span className={cn('dr-badge', sev.badge)}>{incident.severity}</span>
                          <span>{incident.type}</span>
                          <span>·</span>
                          <span>{incident.zone}</span>
                          <span>·</span>
                          <span>{incident.status}</span>
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <button type="button" onClick={closeDispatch} className="dr-btn-secondary" disabled={dispatching}>
                Cancel
              </button>
              <button
                type="submit"
                className="dr-btn-primary"
                disabled={dispatching || openIncidents.length === 0 || !dispatchIncidentId}
              >
                {dispatching ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                {dispatching ? 'Dispatching…' : 'Dispatch team'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? `Edit ${editing.name}` : 'Add a response team'}
        description="Team details help coordinators pick the right crew for every emergency."
        headerIcon={<UsersRound className="h-5 w-5" />}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {formError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dr-label" htmlFor="team-name">
                Team name
              </label>
              <input
                id="team-name"
                className="dr-input"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="e.g. Delta Flood Rescue"
                maxLength={100}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="team-type">
                Team type
              </label>
              <select
                id="team-type"
                className="dr-input"
                value={form.type}
                onChange={(event) => updateField('type', event.target.value as TeamType)}
              >
                {TEAM_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dr-label" htmlFor="team-leader">
                Team leader
              </label>
              <input
                id="team-leader"
                className="dr-input"
                value={form.leader}
                onChange={(event) => updateField('leader', event.target.value)}
                placeholder="Full name and title"
                maxLength={80}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="team-members">
                Team size
              </label>
              <input
                id="team-members"
                type="number"
                min={1}
                className="dr-input"
                value={form.members}
                onChange={(event) => updateField('members', event.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dr-label" htmlFor="team-base">
                Base location
              </label>
              <input
                id="team-base"
                className="dr-input"
                value={form.base}
                onChange={(event) => updateField('base', event.target.value)}
                placeholder="e.g. Guindy"
                maxLength={100}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="team-contact">
                Contact number
              </label>
              <input
                id="team-contact"
                className="dr-input"
                value={form.contact}
                onChange={(event) => updateField('contact', event.target.value)}
                placeholder="+91 94440 00000"
                maxLength={24}
              />
            </div>
          </div>

          <div>
            <label className="dr-label" htmlFor="team-status">
              Availability
            </label>
            {editing?.status === 'Deployed' ? (
              <div className="rounded-2xl border border-ocean-200 bg-ocean-50/60 px-4 py-3 text-xs font-semibold text-ocean-800">
                This team is currently deployed. Use “Recall team” on the card to release it before changing availability.
              </div>
            ) : (
              <select
                id="team-status"
                className="dr-input"
                value={form.status}
                onChange={(event) => updateField('status', event.target.value as TeamStatus)}
              >
                {EDITABLE_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="dr-label" htmlFor="team-skills">
              Skills <span className="font-medium normal-case tracking-normal text-slate-400">(comma separated)</span>
            </label>
            <input
              id="team-skills"
              className="dr-input"
              value={form.skills}
              onChange={(event) => updateField('skills', event.target.value)}
              placeholder="Swift-water rescue, First aid, Debris clearing"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeForm} className="dr-btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="dr-btn-primary" disabled={saving}>
              {saving ? <Spinner className="h-4 w-4" /> : <Check className="h-4 w-4" />}
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add team'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this response team?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed from the roster${
                deleteTarget.assignedIncident ? ' and detached from its current incident' : ''
              }.`
            : ''
        }
        confirmLabel="Remove team"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />
    </div>
  );
}
