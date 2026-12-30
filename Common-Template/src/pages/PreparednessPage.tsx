import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  ListChecks,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ChecklistItem, Drill, DrillType } from '../types';
import {
  CHECKLIST_CATEGORY_STYLES,
  cn,
  formatDate,
  formatDayBadge,
  formatNumber,
  formatTime,
  isManagerRole,
  toDateTimeInputValue,
} from '../lib/format';
import { GUIDES, ZONE_OPTIONS, type Guide } from '../data/guides';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton, Spinner } from '../components/ui/Primitives';

const DRILL_TYPES: DrillType[] = ['Evacuation', 'First Aid', 'Cyclone Preparedness', 'Fire Safety', 'Flood Response'];
const CHECKLIST_CATEGORIES = ['Emergency Kit', 'Family Plan', 'Training', 'Personal'];

const DRILL_TYPE_STYLES: Record<DrillType, { chip: string; tile: string }> = {
  Evacuation: { chip: 'bg-ocean-50 text-ocean-700', tile: 'bg-ocean-50 text-ocean-600' },
  'First Aid': { chip: 'bg-rose-50 text-rose-700', tile: 'bg-rose-50 text-rose-600' },
  'Cyclone Preparedness': { chip: 'bg-aqua-50 text-aqua-700', tile: 'bg-aqua-50 text-aqua-700' },
  'Fire Safety': { chip: 'bg-orange-50 text-orange-700', tile: 'bg-orange-50 text-orange-600' },
  'Flood Response': { chip: 'bg-violet-50 text-violet-700', tile: 'bg-violet-50 text-violet-600' },
};

interface DrillForm {
  title: string;
  type: DrillType;
  description: string;
  zone: string;
  customZone: string;
  date: string;
  durationMins: string;
  host: string;
  capacity: string;
}

function defaultDrillDate(): string {
  const date = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  date.setHours(10, 0, 0, 0);
  return toDateTimeInputValue(date);
}

const EMPTY_DRILL_FORM: DrillForm = {
  title: '',
  type: 'Evacuation',
  description: '',
  zone: ZONE_OPTIONS[0],
  customZone: '',
  date: defaultDrillDate(),
  durationMins: '60',
  host: 'Drillora Community Team',
  capacity: '50',
};

export function PreparednessPage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const isManager = isManagerRole(user?.role);

  const [tab, setTab] = useState<'drills' | 'checklist' | 'guides'>('drills');
  const [drills, setDrills] = useState<Drill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<DrillForm>(EMPTY_DRILL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Drill | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemCategory, setNewItemCategory] = useState(CHECKLIST_CATEGORIES[0]);
  const [checklistBusy, setChecklistBusy] = useState<string | null>(null);
  const [checklistError, setChecklistError] = useState<string | null>(null);
  const checklistLock = useRef(false);

  const [activeGuide, setActiveGuide] = useState<Guide | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await api.get<{ drills: Drill[] }>('/drills');
      setDrills(data.drills);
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

  const checklist = user?.checklist || [];
  const doneCount = checklist.filter((item) => item.done).length;
  const completion = checklist.length ? Math.round((doneCount / checklist.length) * 100) : 0;
  const joinedCount = drills.filter((drill) => drill.joined).length;
  const upcomingCount = drills.filter((drill) => new Date(drill.date).getTime() > Date.now()).length;

  const groupedChecklist = useMemo(() => {
    const groups = new Map<string, ChecklistItem[]>();
    for (const item of checklist) {
      const key = item.category || 'Personal';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(item);
    }
    return Array.from(groups.entries());
  }, [checklist]);

  const startChecklistMutation = (key: string) => {
    if (checklistLock.current) return false;
    checklistLock.current = true;
    setChecklistBusy(key);
    return true;
  };

  const finishChecklistMutation = () => {
    checklistLock.current = false;
    setChecklistBusy(null);
  };

  const toggleJoin = async (drill: Drill) => {
    if (joiningId) return;
    if (new Date(drill.date).getTime() <= Date.now()) {
      toast('This drill has already taken place.', 'error');
      void load(true);
      return;
    }
    setJoiningId(drill.id);
    try {
      const data = await api.post<{ drill: Drill; joined: boolean }>(`/drills/${drill.id}/join`);
      setDrills((prev) => prev.map((item) => (item.id === drill.id ? data.drill : item)));
      toast(
        data.joined
          ? `You're registered for ${drill.title}. See you there!`
          : `Your spot for ${drill.title} has been released.`
      );
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setJoiningId(null);
    }
  };

  const openSchedule = () => {
    setForm({ ...EMPTY_DRILL_FORM, date: defaultDrillDate() });
    setFormError(null);
    setFormOpen(true);
  };

  const closeSchedule = () => {
    if (saving) return;
    setFormOpen(false);
    setFormError(null);
  };

  const updateField = <K extends keyof DrillForm>(key: K, value: DrillForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSchedule = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const zone = form.zone === 'Other' ? form.customZone.trim() : form.zone;
    const when = new Date(form.date);
    const durationMins = Math.round(Number(form.durationMins));
    const capacity = Math.round(Number(form.capacity));

    if (form.title.trim().length < 4) return setFormError('Please give the drill a clear title.');
    if (!zone) return setFormError('Please choose or enter a zone for the drill.');
    if (Number.isNaN(when.getTime())) return setFormError('Please pick a valid date and time.');
    if (when.getTime() <= Date.now()) return setFormError('Drill date must be in the future.');
    if (!Number.isFinite(durationMins) || durationMins < 10 || durationMins > 600) {
      return setFormError('Duration must be between 10 and 600 minutes.');
    }
    if (!Number.isFinite(capacity) || capacity < 1) return setFormError('Capacity must be at least 1 seat.');

    setSaving(true);
    try {
      const data = await api.post<{ drill: Drill }>('/drills', {
        title: form.title.trim(),
        type: form.type,
        description: form.description.trim(),
        zone,
        date: when.toISOString(),
        durationMins,
        host: form.host.trim() || 'Drillora Community Team',
        capacity,
      });
      setDrills((prev) => [...prev, data.drill].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      toast(`Drill scheduled: ${data.drill.title}.`);
      setFormOpen(false);
      setTab('drills');
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDrill = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/drills/${deleteTarget.id}`);
      setDrills((prev) => prev.filter((drill) => drill.id !== deleteTarget.id));
      toast('Drill removed from the calendar.');
      setDeleteTarget(null);
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleChecklist = async (item: ChecklistItem) => {
    if (!startChecklistMutation(item.id)) return;
    setChecklistError(null);
    try {
      const data = await api.patch<{ user: typeof user }>(`/auth/me/checklist/${item.id}`, { done: !item.done });
      if (data.user) updateUser(data.user);
    } catch (err) {
      const message = getErrorMessage(err);
      setChecklistError(message);
      toast(message, 'error');
    } finally {
      finishChecklistMutation();
    }
  };

  const handleAddChecklistItem = async (event: FormEvent) => {
    event.preventDefault();
    const label = newItemLabel.trim();
    if (label.length < 3) {
      setChecklistError('Checklist item must be at least 3 characters long.');
      return;
    }
    if (!startChecklistMutation('new')) return;
    setChecklistError(null);
    try {
      const data = await api.post<{ user: typeof user }>('/auth/me/checklist', {
        label,
        category: newItemCategory,
      });
      if (data.user) updateUser(data.user);
      setNewItemLabel('');
      toast('Added to your readiness checklist.');
    } catch (err) {
      const message = getErrorMessage(err);
      setChecklistError(message);
      toast(message, 'error');
    } finally {
      finishChecklistMutation();
    }
  };

  const handleDeleteChecklistItem = async (item: ChecklistItem) => {
    if (!startChecklistMutation(item.id)) return;
    setChecklistError(null);
    try {
      const data = await api.delete<{ user: typeof user }>(`/auth/me/checklist/${item.id}`);
      if (data.user) updateUser(data.user);
      toast('Checklist item removed.', 'info');
    } catch (err) {
      const message = getErrorMessage(err);
      setChecklistError(message);
      toast(message, 'error');
    } finally {
      finishChecklistMutation();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Readiness & training"
        title="Preparedness hub"
        subtitle="Join community drills, work through your personal readiness checklist and learn what to do before, during and after a disaster."
        actions={
          <>
            <button
              type="button"
              onClick={() => void load(true)}
              className="dr-btn-secondary !px-3.5"
              disabled={refreshing}
              aria-label="Refresh drills"
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {isManager && (
              <button type="button" onClick={openSchedule} className="dr-btn-primary">
                <Plus className="h-4 w-4" /> Schedule drill
              </button>
            )}
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PrepTile label="Upcoming drills" value={upcomingCount} hint="Free community training sessions" icon={GraduationCap} tile="bg-ocean-50 text-ocean-600" />
        <PrepTile label="Drills you joined" value={joinedCount} hint={joinedCount ? 'Your seats are confirmed' : 'Register for your first drill'} icon={CalendarDays} tile="bg-aqua-50 text-aqua-700" />
        <PrepTile label="Checklist complete" value={`${completion}%`} hint={`${doneCount} of ${checklist.length} items done`} icon={ListChecks} tile="bg-violet-50 text-violet-600" />
        <PrepTile label="Safety guides" value={GUIDES.length} hint="Quick, practical playbooks" icon={BookOpen} tile="bg-amber-50 text-amber-600" />
      </section>

      <div className="flex flex-col gap-2 rounded-3xl border border-slate-200/70 bg-white p-2 shadow-card sm:flex-row">
        {(
          [
            { key: 'drills', label: 'Drill calendar', icon: CalendarDays, count: drills.length },
            { key: 'checklist', label: 'My checklist', icon: ListChecks, count: checklist.length },
            { key: 'guides', label: 'Safety guides', icon: BookOpen, count: GUIDES.length },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition',
                tab === item.key
                  ? 'bg-gradient-to-r from-ocean-600 to-aqua-500 text-white shadow-glow-blue'
                  : 'text-slate-600 hover:bg-slate-50'
              )}
            >
              <Icon className="h-4 w-4" /> {item.label}
              <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-extrabold', tab === item.key ? 'bg-white/20' : 'bg-slate-100 text-slate-500')}>
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {tab === 'drills' && (
        <>
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="dr-card p-5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                  <Skeleton className="mt-4 h-3 w-full" />
                  <Skeleton className="mt-2 h-3 w-4/5" />
                  <Skeleton className="mt-5 h-10 w-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => void load()} />
          ) : drills.length === 0 ? (
            <div className="dr-card">
              <EmptyState
                variant="box"
                title="No drills on the calendar yet"
                description="Community drills help everyone practise evacuation routes, first aid and shelter procedures before a real emergency."
                action={
                  isManager ? (
                    <button type="button" onClick={openSchedule} className="dr-btn-primary">
                      <Plus className="h-4 w-4" /> Schedule the first drill
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {drills.map((drill, index) => {
                const badge = formatDayBadge(drill.date);
                const style = DRILL_TYPE_STYLES[drill.type] || DRILL_TYPE_STYLES.Evacuation;
                const past = new Date(drill.date).getTime() <= Date.now();
                const full = drill.attendeeCount >= drill.capacity;
                const percent = drill.capacity ? Math.min(100, Math.round((drill.attendeeCount / drill.capacity) * 100)) : 0;
                const busy = joiningId === drill.id;
                return (
                  <article
                    key={drill.id}
                    className={cn('dr-card dr-card-hover flex min-w-0 flex-col p-5 animate-fade-up', past && 'opacity-80')}
                    style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-[60px] w-[56px] shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-ocean-600 to-aqua-500 text-white shadow-glow-blue">
                        <span className="text-xl font-extrabold leading-none">{badge.day}</span>
                        <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-aqua-100">{badge.month}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn('dr-badge', style.chip)}>{drill.type}</span>
                          {past && <span className="dr-badge bg-slate-100 text-slate-500">Completed</span>}
                          {drill.joined && (
                            <span className="dr-badge bg-aqua-50 text-aqua-700">
                              <Check className="h-3 w-3" /> Joined
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 text-[15px] font-extrabold leading-snug text-navy-900">{drill.title}</h3>
                        <p className="mt-1 text-xs font-semibold text-slate-500">Hosted by {drill.host}</p>
                      </div>
                    </div>

                    {drill.description && (
                      <p className="mt-3.5 line-clamp-3 text-[13px] leading-relaxed text-slate-500">{drill.description}</p>
                    )}

                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl bg-slate-50/80 px-3.5 py-2.5">
                        <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
                          <Clock className="h-3 w-3" /> When
                        </p>
                        <p className="mt-0.5 text-xs font-extrabold text-navy-900">
                          {badge.weekday}, {formatTime(drill.date)}
                        </p>
                        <p className="mt-0.5 text-[10.5px] font-medium text-slate-400">
                          {drill.durationMins} min · {formatDate(drill.date)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-slate-50/80 px-3.5 py-2.5">
                        <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
                          <MapPin className="h-3 w-3" /> Zone
                        </p>
                        <p className="mt-0.5 truncate text-xs font-extrabold text-navy-900">{drill.zone}</p>
                        <p className="mt-0.5 text-[10.5px] font-medium text-slate-400">Venue shared after signup</p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-ocean-500" /> {formatNumber(drill.attendeeCount)} / {formatNumber(drill.capacity)} seats filled
                        </span>
                        <span className={cn(full && !drill.joined ? 'text-rose-600' : 'text-aqua-700')}>{percent}%</span>
                      </div>
                      <ProgressBar
                        value={percent}
                        barClassName={full ? 'bg-rose-500' : 'bg-gradient-to-r from-aqua-400 to-ocean-500'}
                        className="mt-2 h-1.5"
                      />
                    </div>

                    <div className="mt-4 flex flex-1 items-end gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleJoin(drill)}
                        disabled={joiningId !== null || past || (full && !drill.joined)}
                        className={cn(
                          '!flex-1 !py-2.5 !text-xs',
                          drill.joined ? 'dr-btn-secondary !text-aqua-700 hover:!bg-aqua-50' : 'dr-btn-primary'
                        )}
                        title={past ? 'This session has already taken place' : full && !drill.joined ? 'This drill is full' : undefined}
                      >
                        {busy ? (
                          <Spinner className="h-3.5 w-3.5" />
                        ) : drill.joined ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        {past
                          ? 'Session completed'
                          : drill.joined
                          ? 'Joined · Tap to leave'
                          : full
                          ? 'Drill is full'
                          : 'Join this drill'}
                      </button>
                      {isManager && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(drill)}
                          className="dr-icon-btn border border-slate-200 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${drill.title}`}
                          title="Remove drill"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      {tab === 'checklist' && (
        <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-5">
            <section className="dr-card relative overflow-hidden p-5 sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-aqua-200/40 blur-2xl" />
              <div className="relative flex items-center gap-5">
                <div className="relative flex h-[118px] w-[118px] shrink-0 items-center justify-center">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                    <defs>
                      <linearGradient id="checklist-ring" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#14b4ae" />
                        <stop offset="1" stopColor="#1c66e3" />
                      </linearGradient>
                    </defs>
                    <circle cx="60" cy="60" r="50" fill="none" stroke="#e8eef7" strokeWidth="10" />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="url(#checklist-ring)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${(314.16 * completion) / 100} 314.16`}
                      className="transition-[stroke-dasharray] duration-700 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[30px] font-extrabold leading-none tracking-tight text-navy-900">{completion}%</span>
                    <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Ready</span>
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-ocean-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-ocean-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> Personal readiness
                  </p>
                  <h2 className="mt-2.5 text-lg font-extrabold tracking-tight text-navy-900">
                    {completion === 100
                      ? 'You are fully prepared!'
                      : completion >= 60
                      ? 'Almost there — keep going'
                      : 'Build your emergency plan'}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    {doneCount} of {checklist.length} tasks complete. Tick items off as you finish them so your family is ready before the next emergency.
                  </p>
                </div>
              </div>
              <ProgressBar value={completion} className="mt-5 h-2" />
            </section>

            <section className="dr-card p-5 sm:p-6">
              <h3 className="dr-section-title">Add your own task</h3>
              <p className="mt-1 text-xs font-medium text-slate-500">Personalise your checklist for your household, pets or neighbourhood.</p>
              <form onSubmit={handleAddChecklistItem} className="mt-4 space-y-3">
                {checklistError && (
                  <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{checklistError}</span>
                  </div>
                )}
                <div>
                  <label className="dr-label" htmlFor="new-checklist-label">
                    Task
                  </label>
                  <input
                    id="new-checklist-label"
                    className="dr-input"
                    value={newItemLabel}
                    onChange={(event) => setNewItemLabel(event.target.value)}
                    placeholder="e.g. Pack spare medicines for grandparents"
                    maxLength={180}
                  />
                </div>
                <div>
                  <label className="dr-label" htmlFor="new-checklist-category">
                    Category
                  </label>
                  <select
                    id="new-checklist-category"
                    className="dr-input"
                    value={newItemCategory}
                    onChange={(event) => setNewItemCategory(event.target.value)}
                  >
                    {CHECKLIST_CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="dr-btn-primary !w-full" disabled={checklistBusy !== null}>
                  {checklistBusy === 'new' ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  Add to checklist
                </button>
              </form>
            </section>
          </div>

          <div className="space-y-4">
            {checklist.length === 0 ? (
              <div className="dr-card">
                <EmptyState
                  variant="box"
                  title="Your checklist is empty"
                  description="Add a personal task on the left or register a new account to get the default readiness checklist."
                />
              </div>
            ) : (
              groupedChecklist.map(([group, items]) => (
                <section key={group} className="dr-card overflow-hidden">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <span className={cn('dr-badge', CHECKLIST_CATEGORY_STYLES[group] || 'bg-slate-100 text-slate-600')}>{group}</span>
                      <span className="text-xs font-bold text-slate-400">
                        {items.filter((item) => item.done).length}/{items.length} done
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">Tap the circle to update</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {items.map((item) => {
                      const busy = checklistBusy === item.id;
                      return (
                        <div key={item.id} className="flex items-start gap-3 px-5 py-3.5 transition hover:bg-slate-50/60">
                          <button
                            type="button"
                            onClick={() => void handleToggleChecklist(item)}
                            disabled={checklistBusy !== null}
                            aria-label={item.done ? `Mark ${item.label} as not done` : `Mark ${item.label} as done`}
                            className={cn(
                              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition',
                              item.done
                                ? 'border-aqua-500 bg-aqua-500 text-white'
                                : 'border-slate-300 bg-white text-transparent hover:border-ocean-400'
                            )}
                          >
                            {busy ? <Spinner className="h-3 w-3 text-slate-400" /> : <Check className="h-3 w-3" strokeWidth={3} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleChecklist(item)}
                            disabled={checklistBusy !== null}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className={cn('block text-sm font-semibold leading-snug transition', item.done ? 'text-slate-400 line-through' : 'text-slate-700')}>
                              {item.label}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteChecklistItem(item)}
                            disabled={checklistBusy !== null}
                            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                            aria-label={`Remove ${item.label}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'guides' && (
        <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {GUIDES.map((guide, index) => {
            const Icon = guide.icon;
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => setActiveGuide(guide)}
                className="dr-card dr-card-hover group relative overflow-hidden p-5 text-left animate-fade-up"
                style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
              >
                <div className={cn('pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-20 blur-2xl bg-gradient-to-br', guide.tile)} />
                <div className="relative flex items-start gap-4">
                  <span className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-card transition group-hover:scale-105', guide.tile)}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">{guide.readTime}</span>
                    <h3 className="mt-1 text-base font-extrabold text-navy-900 group-hover:text-ocean-700">{guide.title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">{guide.tagline}</p>
                  </div>
                </div>
                <div className="relative mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span className={cn('text-xs font-extrabold', guide.accent)}>
                    {guide.sections.length} quick steps inside
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 transition group-hover:text-ocean-700">
                    Read guide <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </section>
      )}

      <Modal
        open={formOpen}
        onClose={closeSchedule}
        title="Schedule a preparedness drill"
        description="Invite the community to practise evacuation, first aid or disaster response skills."
        headerIcon={<CalendarDays className="h-5 w-5" />}
        size="lg"
      >
        <form onSubmit={handleSchedule} className="space-y-4" noValidate>
          {formError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dr-label" htmlFor="drill-title">
                Drill title
              </label>
              <input
                id="drill-title"
                className="dr-input"
                value={form.title}
                onChange={(event) => updateField('title', event.target.value)}
                placeholder="e.g. School evacuation drill"
                maxLength={140}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="drill-type">
                Drill type
              </label>
              <select
                id="drill-type"
                className="dr-input"
                value={form.type}
                onChange={(event) => updateField('type', event.target.value as DrillType)}
              >
                {DRILL_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dr-label" htmlFor="drill-zone">
                Zone
              </label>
              <select
                id="drill-zone"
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
            <div>
              <label className="dr-label" htmlFor="drill-host">
                Host / organiser
              </label>
              <input
                id="drill-host"
                className="dr-input"
                value={form.host}
                onChange={(event) => updateField('host', event.target.value)}
                placeholder="Drillora Community Team"
                maxLength={100}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="dr-label" htmlFor="drill-date">
                Date & time
              </label>
              <input
                id="drill-date"
                type="datetime-local"
                className="dr-input"
                value={form.date}
                onChange={(event) => updateField('date', event.target.value)}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="drill-duration">
                Duration (minutes)
              </label>
              <input
                id="drill-duration"
                type="number"
                min={10}
                max={600}
                className="dr-input"
                value={form.durationMins}
                onChange={(event) => updateField('durationMins', event.target.value)}
              />
            </div>
            <div>
              <label className="dr-label" htmlFor="drill-capacity">
                Seat capacity
              </label>
              <input
                id="drill-capacity"
                type="number"
                min={1}
                className="dr-input"
                value={form.capacity}
                onChange={(event) => updateField('capacity', event.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="dr-label" htmlFor="drill-description">
              What will participants learn? <span className="font-medium normal-case tracking-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="drill-description"
              className="dr-input min-h-[92px] resize-y"
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Activities, what to bring, who should attend…"
              maxLength={600}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeSchedule} className="dr-btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="dr-btn-primary" disabled={saving}>
              {saving ? <Spinner className="h-4 w-4" /> : <Check className="h-4 w-4" />}
              {saving ? 'Scheduling…' : 'Schedule drill'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(activeGuide)}
        onClose={() => setActiveGuide(null)}
        title={activeGuide?.title}
        description={activeGuide ? `${activeGuide.tagline} · ${activeGuide.readTime}` : undefined}
        headerIcon={activeGuide ? <activeGuide.icon className="h-5 w-5" /> : undefined}
        size="lg"
      >
        {activeGuide && (
          <div className="space-y-4">
            {activeGuide.sections.map((section, index) => (
              <section key={section.heading} className={cn('rounded-3xl border border-slate-100 p-4', activeGuide.tint)}>
                <h3 className={cn('flex items-center gap-2 text-sm font-extrabold', activeGuide.accent)}>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-[11px] font-extrabold text-slate-700 shadow-sm">
                    {index + 1}
                  </span>
                  {section.heading}
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {section.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-700">
                      <CheckCircle2 className={cn('mt-0.5 h-4 w-4 shrink-0', activeGuide.accent)} />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <p className="rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
              In any life-threatening emergency, call <span className="font-extrabold text-slate-700">112</span> first and follow instructions from local authorities.
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this drill?"
        message={
          deleteTarget
            ? `"${deleteTarget.title}" will be removed from the calendar and everyone who registered will lose their spot.`
            : ''
        }
        confirmLabel="Remove drill"
        loading={deleting}
        onConfirm={() => void handleDeleteDrill()}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />
    </div>
  );
}

function PrepTile({
  label,
  value,
  hint,
  icon: Icon,
  tile,
}: {
  label: string;
  value: number | string;
  hint: string;
  icon: LucideIcon;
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
