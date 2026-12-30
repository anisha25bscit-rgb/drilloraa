import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BedDouble,
  Building2,
  Check,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Reservation, Shelter, ShelterStatus } from '../types';
import {
  cn,
  formatDateTime,
  formatNumber,
  getShelterAvailability,
  isManagerRole,
} from '../lib/format';
import { ZONE_OPTIONS } from '../data/guides';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton, Spinner } from '../components/ui/Primitives';

interface ShelterForm {
  name: string;
  zone: string;
  customZone: string;
  address: string;
  capacity: string;
  occupancy: string;
  contact: string;
  managedBy: string;
  amenities: string;
  status: ShelterStatus;
}

const EMPTY_FORM: ShelterForm = {
  name: '',
  zone: ZONE_OPTIONS[0],
  customZone: '',
  address: '',
  capacity: '100',
  occupancy: '0',
  contact: '',
  managedBy: 'Drillora Relief Cell',
  amenities: 'Drinking Water, Medical Aid, Hot Meals',
  status: 'Open',
};

export function SheltersPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isManager = isManagerRole(user?.role);

  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState('');
  const [zone, setZone] = useState('All');
  const [availability, setAvailability] = useState<'All' | 'Available' | 'Almost full' | 'Full'>('All');

  const [reserveTarget, setReserveTarget] = useState<Shelter | null>(null);
  const [partySize, setPartySize] = useState(1);
  const [reserving, setReserving] = useState(false);
  const [reserveError, setReserveError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Shelter | null>(null);
  const [form, setForm] = useState<ShelterForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Shelter | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [shelterData, reservationData] = await Promise.all([
        api.get<{ shelters: Shelter[] }>('/shelters'),
        api.get<{ reservation: Reservation | null }>('/reservations/me'),
      ]);
      setShelters(shelterData.shelters);
      setReservation(reservationData.reservation);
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

  const zones = useMemo(() => Array.from(new Set(shelters.map((item) => item.zone))).sort(), [shelters]);

  const stats = useMemo(() => {
    const open = shelters.filter((item) => item.status === 'Open');
    const capacity = open.reduce((sum, item) => sum + item.capacity, 0);
    const occupied = open.reduce((sum, item) => sum + item.occupancy, 0);
    return {
      open: open.length,
      totalBeds: capacity,
      availableBeds: Math.max(0, capacity - occupied),
      usagePct: capacity ? Math.round((occupied / capacity) * 100) : 0,
      occupied,
    };
  }, [shelters]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shelters.filter((shelter) => {
      const info = getShelterAvailability(shelter);
      if (zone !== 'All' && shelter.zone !== zone) return false;
      if (availability === 'Available' && !(shelter.status === 'Open' && info.available > 0)) return false;
      if (availability === 'Almost full' && info.tone !== 'almost') return false;
      if (availability === 'Full' && info.tone !== 'full') return false;
      if (!q) return true;
      return [shelter.name, shelter.zone, shelter.address, shelter.amenities.join(' '), shelter.managedBy || '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [shelters, query, zone, availability]);

  const hasFilters = query.trim() !== '' || zone !== 'All' || availability !== 'All';

  const clearFilters = () => {
    setQuery('');
    setZone('All');
    setAvailability('All');
  };

  const openReserve = (shelter: Shelter) => {
    setReserveTarget(shelter);
    setPartySize(1);
    setReserveError(null);
  };

  const closeReserve = () => {
    if (reserving) return;
    setReserveTarget(null);
    setReserveError(null);
  };

  const handleReserve = async (event: FormEvent) => {
    event.preventDefault();
    if (!reserveTarget) return;
    const available = Math.max(0, reserveTarget.capacity - reserveTarget.occupancy);
    if (partySize < 1 || partySize > 20) return setReserveError('Choose between 1 and 20 beds.');
    if (reserveTarget.status !== 'Open') return setReserveError('This shelter is currently closed for new arrivals.');
    if (partySize > available) return setReserveError(`Only ${available} bed${available === 1 ? '' : 's'} available here.`);

    setReserving(true);
    setReserveError(null);
    try {
      const data = await api.post<{ reservation: Reservation }>(`/shelters/${reserveTarget.id}/reserve`, {
        partySize,
      });
      setReservation(data.reservation);
      setShelters((prev) =>
        prev.map((item) =>
          item.id === reserveTarget.id
            ? { ...item, occupancy: Math.min(item.capacity, item.occupancy + partySize) }
            : item
        )
      );
      toast(`${partySize} bed${partySize === 1 ? '' : 's'} reserved at ${reserveTarget.name}.`);
      setReserveTarget(null);
    } catch (err) {
      setReserveError(getErrorMessage(err));
    } finally {
      setReserving(false);
    }
  };

  const handleCancelReservation = async () => {
    if (!reservation) return;
    setCancelling(true);
    try {
      await api.delete(`/reservations/${reservation.id}`);
      setShelters((prev) =>
        prev.map((item) =>
          item.id === reservation.shelter.id
            ? { ...item, occupancy: Math.max(0, item.occupancy - reservation.partySize) }
            : item
        )
      );
      toast('Reservation cancelled and beds released.');
      setReservation(null);
      setCancelOpen(false);
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, zone: ZONE_OPTIONS[0] });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (shelter: Shelter) => {
    setEditing(shelter);
    setForm({
      name: shelter.name,
      zone: ZONE_OPTIONS.includes(shelter.zone) ? shelter.zone : 'Other',
      customZone: ZONE_OPTIONS.includes(shelter.zone) ? '' : shelter.zone,
      address: shelter.address,
      capacity: String(shelter.capacity),
      occupancy: String(shelter.occupancy),
      contact: shelter.contact,
      managedBy: shelter.managedBy || 'Drillora Relief Cell',
      amenities: shelter.amenities.join(', '),
      status: shelter.status,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setFormError(null);
  };

  const updateField = <K extends keyof ShelterForm>(key: K, value: ShelterForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const zoneValue = form.zone === 'Other' ? form.customZone.trim() : form.zone;
    const capacity = Math.round(Number(form.capacity));
    const occupancy = Math.round(Number(form.occupancy));

    if (form.name.trim().length < 3) return setFormError('Shelter name must be at least 3 characters long.');
    if (!zoneValue) return setFormError('Please choose or enter a zone.');
    if (form.address.trim().length < 5) return setFormError('Please add a full address for this shelter.');
    if (!Number.isFinite(capacity) || capacity < 1) return setFormError('Capacity must be at least 1 bed.');
    if (!Number.isFinite(occupancy) || occupancy < 0) return setFormError('Occupancy cannot be negative.');
    if (occupancy > capacity) return setFormError('Occupancy cannot exceed total capacity.');

    const payload = {
      name: form.name.trim(),
      zone: zoneValue,
      address: form.address.trim(),
      capacity,
      occupancy,
      contact: form.contact.trim(),
      managedBy: form.managedBy.trim() || 'Drillora Relief Cell',
      amenities: form.amenities
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      status: form.status,
    };

    setSaving(true);
    try {
      if (editing) {
        const data = await api.patch<{ shelter: Shelter }>(`/shelters/${editing.id}`, payload);
        setShelters((prev) => prev.map((item) => (item.id === editing.id ? data.shelter : item)));
        toast(`${data.shelter.name} updated.`);
      } else {
        const data = await api.post<{ shelter: Shelter }>('/shelters', payload);
        setShelters((prev) => [data.shelter, ...prev]);
        toast(`${data.shelter.name} added to the shelter directory.`);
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
      await api.delete(`/shelters/${deleteTarget.id}`);
      setShelters((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (reservation?.shelter.id === deleteTarget.id) setReservation(null);
      toast('Shelter removed from the directory.');
      setDeleteTarget(null);
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const targetAvailable = reserveTarget ? Math.max(0, reserveTarget.capacity - reserveTarget.occupancy) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Safe places"
        title="Emergency shelters"
        subtitle="Find open shelters near you, check live bed availability and reserve beds for your family before you travel."
        actions={
          <>
            <button
              type="button"
              onClick={() => void load(true)}
              className="dr-btn-secondary !px-3.5"
              disabled={refreshing}
              aria-label="Refresh shelters"
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {isManager && (
              <button type="button" onClick={openCreate} className="dr-btn-primary">
                <Plus className="h-4 w-4" /> Add shelter
              </button>
            )}
          </>
        }
      />

      <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#07162e] via-[#0c2a5c] to-[#0c4c60] p-6 text-white shadow-lift animate-fade-up sm:p-7">
        <div className="grid-pattern-light pointer-events-none absolute inset-0 opacity-50" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-aqua-400/25 blur-3xl" />
        <div className="relative grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-aqua-300/30 bg-aqua-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-aqua-200">
              <ShieldCheck className="h-3.5 w-3.5" /> Live shelter network
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-[28px]">
              {formatNumber(stats.availableBeds)} beds ready across {stats.open} open shelters
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ocean-100/80">
              Shelters are staffed by relief teams and update occupancy in real time. Reserve beds ahead of arrival so
              your family has a confirmed place to stay.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 rounded-3xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
            <div>
              <p className="text-2xl font-extrabold">{stats.open}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ocean-100/65">Open now</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold">{formatNumber(stats.totalBeds)}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ocean-100/65">Total beds</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold">{stats.usagePct}%</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ocean-100/65">In use</p>
            </div>
          </div>
        </div>
      </section>

      {reservation && (
        <section className="dr-card relative overflow-hidden border-aqua-200/70 bg-gradient-to-r from-aqua-50 via-white to-ocean-50/60 p-5 animate-fade-up sm:p-6">
          <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-aqua-200/40 blur-2xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-aqua-500 to-ocean-500 text-white shadow-glow">
                <BedDouble className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-aqua-700">Your active reservation</p>
                <p className="mt-1 text-base font-extrabold text-navy-900">
                  {reservation.partySize} bed{reservation.partySize === 1 ? '' : 's'} at {reservation.shelter.name}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {reservation.shelter.address} · Booked {formatDateTime(reservation.createdAt)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {reservation.shelter.contact && (
                <a href={`tel:${reservation.shelter.contact}`} className="dr-btn-secondary !py-2.5">
                  <Phone className="h-4 w-4" /> Call shelter
                </a>
              )}
              <button type="button" onClick={() => setCancelOpen(true)} className="dr-btn-ghost !text-rose-600 hover:!bg-rose-50">
                Cancel reservation
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="dr-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="dr-input !pl-11"
              placeholder="Search shelters by name, area or amenity…"
              aria-label="Search shelters"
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
              value={zone}
              onChange={(event) => setZone(event.target.value)}
              className="dr-input !w-auto !py-2.5 !text-xs"
              aria-label="Filter by zone"
            >
              <option value="All">All zones</option>
              {zones.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {(['All', 'Available', 'Almost full', 'Full'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setAvailability(item)}
                className={cn('dr-chip !px-3 !py-1.5 !text-[11px]', availability === item && 'dr-chip-active')}
              >
                {item === 'All' ? 'All shelters' : item}
              </button>
            ))}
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
              <Skeleton className="h-12 w-12 rounded-2xl" />
              <Skeleton className="mt-4 h-5 w-3/4" />
              <Skeleton className="mt-2 h-3 w-1/2" />
              <Skeleton className="mt-4 h-2 w-full" />
              <Skeleton className="mt-5 h-10 w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <div className="dr-card">
          <EmptyState
            variant="shelter"
            title={hasFilters ? 'No shelters match your search' : 'No shelters listed yet'}
            description={
              hasFilters
                ? 'Try another zone or clear the availability filter to see every shelter.'
                : 'Shelters added by coordinators will appear here with live bed availability.'
            }
            action={
              hasFilters ? (
                <button type="button" onClick={clearFilters} className="dr-btn-secondary">
                  Clear all filters
                </button>
              ) : isManager ? (
                <button type="button" onClick={openCreate} className="dr-btn-primary">
                  <Plus className="h-4 w-4" /> Add the first shelter
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((shelter, index) => {
            const info = getShelterAvailability(shelter);
            const reserveDisabled = reservation !== null || shelter.status !== 'Open' || info.available <= 0;
            return (
              <article
                key={shelter.id}
                className="dr-card dr-card-hover flex min-w-0 flex-col p-5 animate-fade-up"
                style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={cn(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
                      info.tone === 'closed'
                        ? 'bg-slate-100 text-slate-500'
                        : info.tone === 'full'
                        ? 'bg-rose-50 text-rose-600'
                        : info.tone === 'almost'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-gradient-to-br from-aqua-500 to-ocean-500 text-white shadow-glow'
                    )}
                  >
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn('dr-badge', info.badge)}>
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            info.tone === 'open'
                              ? 'bg-aqua-500'
                              : info.tone === 'almost'
                              ? 'bg-amber-500'
                              : info.tone === 'full'
                              ? 'bg-rose-500'
                              : 'bg-slate-400'
                          )}
                        />
                        {info.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400">
                        <MapPin className="h-3.5 w-3.5 text-aqua-600" /> {shelter.zone}
                      </span>
                    </div>
                    <h3 className="mt-2 text-[15px] font-extrabold leading-snug text-navy-900">{shelter.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{shelter.address}</p>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl bg-slate-50/80 p-3.5">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">Beds available</p>
                      <p className="mt-0.5 text-xl font-extrabold leading-none text-navy-900">
                        {shelter.status === 'Closed' ? '—' : formatNumber(info.available)}
                        {shelter.status === 'Open' && (
                          <span className="ml-1.5 text-xs font-semibold text-slate-400">of {formatNumber(shelter.capacity)}</span>
                        )}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold text-slate-600">{info.percent}% full</span>
                  </div>
                  <ProgressBar value={info.percent} barClassName={info.bar} className="mt-2.5 h-2" />
                  <p className="mt-2 text-[11px] font-medium text-slate-500">
                    {shelter.status === 'Closed'
                      ? 'Closed for new arrivals'
                      : `${formatNumber(shelter.occupancy)} people currently staying`}
                  </p>
                </div>

                {shelter.amenities.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {shelter.amenities.slice(0, 4).map((amenity) => (
                      <span key={amenity} className="inline-flex items-center gap-1 rounded-full bg-ocean-50 px-2.5 py-1 text-[10.5px] font-bold text-ocean-700">
                        <Check className="h-3 w-3" /> {amenity}
                      </span>
                    ))}
                    {shelter.amenities.length > 4 && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-500">
                        +{shelter.amenities.length - 4} more
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3.5 text-[11px] font-medium text-slate-500">
                  <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{shelter.managedBy || 'Drillora Relief Cell'}</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {shelter.contact && (
                    <a href={`tel:${shelter.contact}`} className="dr-btn-secondary !flex-1 !px-3 !py-2.5 !text-xs">
                      <Phone className="h-3.5 w-3.5" /> Call
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openReserve(shelter)}
                    disabled={reserveDisabled}
                    className="dr-btn-primary !flex-1 !px-3 !py-2.5 !text-xs"
                    title={
                      reservation
                        ? 'Cancel your existing reservation before booking another shelter'
                        : info.available <= 0
                        ? 'No beds available'
                        : shelter.status !== 'Open'
                        ? 'Shelter is closed'
                        : undefined
                    }
                  >
                    <BedDouble className="h-3.5 w-3.5" />
                    {reservation?.shelter.id === shelter.id ? 'Reserved' : 'Reserve beds'}
                  </button>
                  {isManager && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(shelter)}
                        className="dr-icon-btn border border-slate-200"
                        aria-label={`Edit ${shelter.name}`}
                        title="Edit shelter"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(shelter)}
                        className="dr-icon-btn border border-slate-200 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Delete ${shelter.name}`}
                        title="Delete shelter"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <Modal
        open={Boolean(reserveTarget)}
        onClose={closeReserve}
        title={reserveTarget ? `Reserve beds at ${reserveTarget.name}` : 'Reserve beds'}
        description="Choose how many people are in your party. Reserved beds are held at the shelter for you."
        headerIcon={<BedDouble className="h-5 w-5" />}
        size="sm"
      >
        {reserveTarget && (
          <form onSubmit={handleReserve} className="space-y-4">
            {reserveError && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{reserveError}</span>
              </div>
            )}

            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm">
              <p className="font-extrabold text-navy-900">{reserveTarget.name}</p>
              <p className="mt-1 text-xs text-slate-500">{reserveTarget.address}</p>
              <div className="mt-3 flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Available right now</span>
                <span className="font-extrabold text-aqua-700">{formatNumber(targetAvailable)} beds</span>
              </div>
            </div>

            <div>
              <label className="dr-label" htmlFor="party-size">
                Party size
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPartySize((value) => Math.max(1, value - 1))}
                  className="dr-btn-secondary !h-12 !w-12 !px-0 !text-lg"
                  aria-label="Decrease party size"
                >
                  −
                </button>
                <input
                  id="party-size"
                  type="number"
                  min={1}
                  max={Math.min(20, targetAvailable)}
                  value={partySize}
                  onChange={(event) => setPartySize(Math.max(1, Math.min(20, Math.round(Number(event.target.value) || 1))))}
                  className="dr-input text-center !text-lg !font-extrabold"
                />
                <button
                  type="button"
                  onClick={() => setPartySize((value) => Math.min(20, targetAvailable, value + 1))}
                  className="dr-btn-secondary !h-12 !w-12 !px-0 !text-lg"
                  aria-label="Increase party size"
                >
                  +
                </button>
              </div>
              <p className="mt-2 text-[11px] font-medium text-slate-400">You can reserve up to 20 beds at a time.</p>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <button type="button" onClick={closeReserve} className="dr-btn-secondary" disabled={reserving}>
                Cancel
              </button>
              <button type="submit" className="dr-btn-primary" disabled={reserving || targetAvailable <= 0}>
                {reserving ? <Spinner className="h-4 w-4" /> : <BedDouble className="h-4 w-4" />}
                {reserving ? 'Reserving…' : `Reserve ${partySize} bed${partySize === 1 ? '' : 's'}`}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? `Edit ${editing.name}` : 'Add a shelter'}
        description="Shelter details are visible to everyone in the community as soon as you save."
        headerIcon={<Building2 className="h-5 w-5" />}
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
              <label className="dr-label" htmlFor="shelter-name">
                Shelter name
              </label>
              <input
                id="shelter-name"
                className="dr-input"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="e.g. Adyar Community Hall"
                maxLength={120}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="shelter-zone">
                Zone
              </label>
              <select
                id="shelter-zone"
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
                  placeholder="Enter zone name"
                  maxLength={80}
                />
              )}
            </div>
          </div>

          <div>
            <label className="dr-label" htmlFor="shelter-address">
              Full address
            </label>
            <input
              id="shelter-address"
              className="dr-input"
              value={form.address}
              onChange={(event) => updateField('address', event.target.value)}
              placeholder="Street, area, city and PIN code"
              maxLength={220}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="dr-label" htmlFor="shelter-capacity">
                Total capacity (beds)
              </label>
              <input
                id="shelter-capacity"
                type="number"
                min={1}
                className="dr-input"
                value={form.capacity}
                onChange={(event) => updateField('capacity', event.target.value)}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="shelter-occupancy">
                Current occupancy
              </label>
              <input
                id="shelter-occupancy"
                type="number"
                min={0}
                className="dr-input"
                value={form.occupancy}
                onChange={(event) => updateField('occupancy', event.target.value)}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="shelter-status">
                Status
              </label>
              <select
                id="shelter-status"
                className="dr-input"
                value={form.status}
                onChange={(event) => updateField('status', event.target.value as ShelterStatus)}
              >
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dr-label" htmlFor="shelter-contact">
                Contact number
              </label>
              <input
                id="shelter-contact"
                className="dr-input"
                value={form.contact}
                onChange={(event) => updateField('contact', event.target.value)}
                placeholder="+91 44 2445 1100"
                maxLength={24}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="shelter-manager">
                Managed by
              </label>
              <input
                id="shelter-manager"
                className="dr-input"
                value={form.managedBy}
                onChange={(event) => updateField('managedBy', event.target.value)}
                placeholder="Greater Chennai Corporation"
                maxLength={100}
              />
            </div>
          </div>

          <div>
            <label className="dr-label" htmlFor="shelter-amenities">
              Amenities <span className="font-medium normal-case tracking-normal text-slate-400">(comma separated)</span>
            </label>
            <input
              id="shelter-amenities"
              className="dr-input"
              value={form.amenities}
              onChange={(event) => updateField('amenities', event.target.value)}
              placeholder="Drinking Water, Medical Aid, Hot Meals"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeForm} className="dr-btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="dr-btn-primary" disabled={saving}>
              {saving ? <Spinner className="h-4 w-4" /> : <Check className="h-4 w-4" />}
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add shelter'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel your reservation?"
        message={
          reservation
            ? `Your ${reservation.partySize}-bed reservation at ${reservation.shelter.name} will be released so others can use those beds.`
            : ''
        }
        confirmLabel="Cancel reservation"
        cancelLabel="Keep reservation"
        loading={cancelling}
        onConfirm={() => void handleCancelReservation()}
        onClose={() => (cancelling ? undefined : setCancelOpen(false))}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this shelter?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed from the directory and any active reservations there will be cancelled.`
            : ''
        }
        confirmLabel="Remove shelter"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />
    </div>
  );
}
