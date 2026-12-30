import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  GraduationCap,
  Home,
  Lightbulb,
  PackageCheck,
  Plus,
  Settings2,
  ShieldCheck,
  Siren,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { ActivityItem, DashboardData, Incident, Shelter } from '../types';
import {
  ACTIVITY_STYLES,
  INCIDENT_TYPE_COLORS,
  SEVERITY_STYLES,
  cn,
  formatDate,
  formatNumber,
  greetingForNow,
  roleLabel,
  timeAgo,
} from '../lib/format';
import { DashboardHeroIllustration } from '../components/illustrations/Illustrations';
import { OperationsMap } from '../components/dashboard/OperationsMap';
import { IncidentTypeIcon } from '../components/domain/Badges';
import { EmptyState, ErrorState, PageLoader, ProgressBar, Skeleton } from '../components/ui/Primitives';

const ACTIVITY_ICONS: Record<ActivityItem['type'], LucideIcon> = {
  incident: Siren,
  shelter: Home,
  resource: PackageCheck,
  team: Users,
  drill: GraduationCap,
  auth: UserRound,
  system: Settings2,
};

interface MapData {
  incidents: Incident[];
  shelters: Shelter[];
}

export function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [mapData, setMapData] = useState<MapData>({ incidents: [], shelters: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dash, incidentData, shelterData] = await Promise.all([
        api.get<DashboardData>('/dashboard'),
        api.get<{ incidents: Incident[] }>('/incidents'),
        api.get<{ shelters: Shelter[] }>('/shelters'),
      ]);
      setDashboard(dash);
      setMapData({ incidents: incidentData.incidents, shelters: shelterData.shelters });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = dashboard?.stats;
  const readinessEntries = useMemo(() => {
    if (!dashboard) return [];
    return [
      { key: 'shelter', label: 'Shelter capacity', value: dashboard.readiness.shelter, bar: 'bg-gradient-to-r from-aqua-400 to-aqua-500' },
      { key: 'teams', label: 'Response teams', value: dashboard.readiness.teams, bar: 'bg-gradient-to-r from-ocean-500 to-ocean-600' },
      { key: 'supplies', label: 'Relief supplies', value: dashboard.readiness.supplies, bar: 'bg-gradient-to-r from-violet-400 to-violet-500' },
    ];
  }, [dashboard]);

  if (loading && !dashboard) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-[248px] rounded-[32px]" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="dr-card p-5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-11 w-11 rounded-2xl" />
                <Skeleton className="h-5 w-5 rounded-lg" />
              </div>
              <Skeleton className="mt-5 h-8 w-24" />
              <Skeleton className="mt-2 h-3 w-2/3" />
              <Skeleton className="mt-4 h-1.5 w-full" />
            </div>
          ))}
        </div>
        <div className="grid gap-5 xl:grid-cols-3">
          <Skeleton className="h-[420px] rounded-3xl xl:col-span-2" />
          <Skeleton className="h-[420px] rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !dashboard || !stats) {
    return (
      <ErrorState
        message={error || 'The dashboard did not return any data.'}
        onRetry={() => {
          void load();
        }}
        className="mt-10"
      />
    );
  }

  const firstName = user?.name.split(' ')[0] || 'there';
  const today = formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' });
  const activeTypes = dashboard.incidentsByType.reduce((sum, item) => sum + item.value, 0);

  const weakest = [...readinessEntries].sort((a, b) => a.value - b.value)[0];
  const insight =
    weakest?.key === 'teams'
      ? 'Team availability is the biggest gap. Recall standby crews or onboard volunteers to lift response readiness.'
      : weakest?.key === 'supplies'
      ? 'Relief supplies need attention. Replenish low-stock items so requests can be approved without delay.'
      : 'Shelter capacity is tight. Open additional beds or release unused reservations before the next surge.';

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#07162e] via-[#0c2a5c] to-[#0c4c60] p-6 text-white shadow-lift animate-fade-up sm:p-8">
        <div className="grid-pattern-light pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 animate-blob rounded-full bg-ocean-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-1/4 h-72 w-72 animate-blob rounded-full bg-aqua-400/20 blur-3xl [animation-delay:3s]" />

        <div className="relative grid items-center gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-aqua-300/30 bg-aqua-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-aqua-200">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aqua-300 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-aqua-300" />
                </span>
                Live command centre
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-ocean-100">
                <ShieldCheck className="h-3.5 w-3.5 text-aqua-300" />
                {user ? roleLabel(user.role) : 'Community Member'}
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-[34px]">
              {greetingForNow()}, {firstName}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ocean-100/85 sm:text-[15px]">
              {stats.activeIncidents > 0
                ? `${stats.activeIncidents} active incident${stats.activeIncidents === 1 ? '' : 's'} are being tracked across Chennai, with ${formatNumber(stats.availableBeds)} shelter beds ready right now.`
                : `All clear across Chennai for now. ${formatNumber(stats.availableBeds)} shelter beds and ${stats.availableTeams} response teams are standing by.`}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link to="/app/incidents?new=1" className="dr-btn-primary !bg-white !bg-none !text-navy-900 !shadow-lg hover:!bg-ocean-50">
                <Plus className="h-4 w-4" /> Report an incident
              </Link>
              <Link
                to="/app/shelters"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20 active:scale-[0.98]"
              >
                <Home className="h-4 w-4" /> Find a shelter
              </Link>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-100/70">
                <CalendarDays className="h-3.5 w-3.5" /> {today}
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[380px] lg:max-w-none">
            <DashboardHeroIllustration />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          to="/app/incidents"
          label="Active incidents"
          value={stats.activeIncidents}
          hint={`${stats.criticalIncidents} critical · ${stats.resolvedIncidents} resolved`}
          icon={Siren}
          tile="bg-rose-50 text-rose-600"
          progress={stats.totalIncidents ? Math.round((stats.activeIncidents / stats.totalIncidents) * 100) : 0}
          bar="bg-gradient-to-r from-rose-400 to-rose-500"
          delay={0.05}
        />
        <StatCard
          to="/app/shelters"
          label="Open shelters"
          value={stats.openShelters}
          hint={`${formatNumber(stats.availableBeds)} of ${formatNumber(stats.totalCapacity)} beds free`}
          icon={Home}
          tile="bg-aqua-50 text-aqua-600"
          progress={stats.shelterUsagePct}
          bar={stats.shelterUsagePct >= 85 ? 'bg-amber-500' : 'bg-gradient-to-r from-aqua-400 to-ocean-500'}
          delay={0.1}
        />
        <StatCard
          to="/app/teams"
          label="Teams ready"
          value={stats.availableTeams}
          hint={`of ${stats.totalTeams} teams · ${stats.deployedTeams} deployed · ${formatNumber(stats.totalPersonnel)} personnel`}
          icon={Users}
          tile="bg-ocean-50 text-ocean-600"
          progress={stats.totalTeams ? Math.round((stats.availableTeams / stats.totalTeams) * 100) : 0}
          bar="bg-gradient-to-r from-ocean-400 to-ocean-600"
          delay={0.15}
        />
        <StatCard
          to="/app/resources"
          label="Supply health"
          value={`${stats.resourceHealthPct}%`}
          hint={`${stats.lowStockResources} low stock · ${stats.pendingRequests} pending request${stats.pendingRequests === 1 ? '' : 's'}`}
          icon={PackageCheck}
          tile="bg-violet-50 text-violet-600"
          progress={stats.resourceHealthPct}
          bar="bg-gradient-to-r from-violet-400 to-violet-500"
          delay={0.2}
        />
      </section>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <OperationsMap incidents={mapData.incidents} shelters={mapData.shelters} />
        </div>

        <section className="dr-card flex flex-col p-5 sm:p-6">
          <div>
            <h2 className="dr-section-title">Community resilience</h2>
            <p className="mt-1 text-xs font-medium text-slate-500">
              A single view of how ready Chennai is to absorb the next emergency.
            </p>
          </div>

          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row xl:flex-col xl:gap-5 2xl:flex-row">
            <div className="relative flex h-[150px] w-[150px] shrink-0 items-center justify-center">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <defs>
                  <linearGradient id="resilience-gradient" x1="0" y1="0" x2="1" y2="1">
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
                  stroke="url(#resilience-gradient)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(314.16 * dashboard.resilienceScore) / 100} 314.16`}
                  className="transition-[stroke-dasharray] duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[34px] font-extrabold leading-none tracking-tight text-navy-900">
                  {dashboard.resilienceScore}
                </span>
                <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">of 100</span>
                <span
                  className={cn(
                    'mt-2 rounded-full px-2.5 py-1 text-[11px] font-bold',
                    dashboard.resilienceScore >= 75
                      ? 'bg-aqua-50 text-aqua-700'
                      : dashboard.resilienceScore >= 55
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                  )}
                >
                  {dashboard.resilienceLabel}
                </span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-3.5">
              {readinessEntries.map((entry) => (
                <div key={entry.key}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">{entry.label}</span>
                    <span className="font-extrabold text-navy-900">{entry.value}%</span>
                  </div>
                  <ProgressBar value={entry.value} barClassName={entry.bar} className="h-1.5" />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-ocean-100 bg-ocean-50/70 p-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-ocean-600 shadow-sm">
              <Lightbulb className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ocean-700">Readiness cue</p>
              <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600">{insight}</p>
            </div>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
            Blended from shelter capacity (30%), team availability (35%) and relief supply health (35%).
          </p>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="dr-card min-w-0 p-5 sm:p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="dr-section-title">Priority incidents</h2>
              <p className="mt-1 text-xs font-medium text-slate-500">Most recent unresolved emergencies needing attention</p>
            </div>
            <Link
              to="/app/incidents"
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-ocean-600 transition hover:bg-ocean-50"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {dashboard.recentIncidents.length === 0 ? (
            <EmptyState
              title="No unresolved incidents"
              description="Every reported incident has been resolved. Nice work, team."
              className="py-6"
            />
          ) : (
            <div className="space-y-2">
              {dashboard.recentIncidents.map((incident) => {
                const severity = SEVERITY_STYLES[incident.severity] || SEVERITY_STYLES.Moderate;
                return (
                  <Link
                    key={incident.id}
                    to="/app/incidents"
                    className="group flex items-start gap-3.5 rounded-2xl border border-transparent p-3 transition hover:border-slate-100 hover:bg-slate-50/80"
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105"
                      style={{ backgroundColor: `${severity.hex}18`, color: severity.hex }}
                    >
                      <IncidentTypeIcon type={incident.type} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                        <p className="text-sm font-bold leading-snug text-navy-900 group-hover:text-ocean-700">{incident.title}</p>
                        <span className={cn('dr-badge shrink-0', severity.badge)}>
                          <span className={cn('h-1.5 w-1.5 rounded-full', severity.dot)} />
                          {incident.severity}
                        </span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500">
                        <span className="font-semibold text-slate-600">{incident.type}</span>
                        <span className="text-slate-300">•</span>
                        <span>{incident.zone}</span>
                        <span className="text-slate-300">•</span>
                        <span>{formatNumber(incident.affectedPeople)} affected</span>
                        <span className="text-slate-300">•</span>
                        <span>{timeAgo(incident.createdAt)}</span>
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="dr-card flex min-w-0 flex-col p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="dr-section-title">Live activity</h2>
              <p className="mt-1 text-xs font-medium text-slate-500">Latest actions from the control room</p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ocean-50 text-ocean-600">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>

          {dashboard.activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Activity will appear here as your team takes action.</p>
          ) : (
            <div className="space-y-0">
              {dashboard.activity.map((item, index) => {
                const style = ACTIVITY_STYLES[item.severity] || ACTIVITY_STYLES.info;
                const Icon = ACTIVITY_ICONS[item.type] || Sparkles;
                return (
                  <div key={item.id} className={cn('relative flex gap-3', index < dashboard.activity.length - 1 ? 'pb-4' : '')}>
                    {index < dashboard.activity.length - 1 && (
                      <span className="absolute left-[17px] top-9 h-[calc(100%-28px)] w-px bg-slate-100" aria-hidden="true" />
                    )}
                    <span className={cn('relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', style.tile)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="text-[13px] font-semibold leading-snug text-slate-700">{item.message}</p>
                      <p className="mt-1 text-[11px] font-medium text-slate-400">
                        {item.actorName} · {timeAgo(item.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="dr-card min-w-0 p-5 sm:p-6">
          <div className="mb-2">
            <h2 className="dr-section-title">Incident mix</h2>
            <p className="mt-1 text-xs font-medium text-slate-500">Unresolved incidents grouped by emergency type</p>
          </div>

          {dashboard.incidentsByType.length === 0 ? (
            <EmptyState title="No active incidents" description="The incident mix chart will fill up as new reports arrive." className="py-6" />
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="relative h-[220px] w-full max-w-[240px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboard.incidentsByType}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={64}
                      outerRadius={88}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {dashboard.incidentsByType.map((entry) => (
                        <Cell key={entry.name} fill={INCIDENT_TYPE_COLORS[entry.name] || '#64748b'} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: 16,
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 12px 30px -12px rgba(15,35,75,.25)',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold leading-none text-navy-900">{activeTypes}</span>
                  <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Active</span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2">
                {dashboard.incidentsByType.map((entry) => (
                  <div key={entry.name} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2">
                    <span className="flex items-center gap-2 text-xs font-bold text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: INCIDENT_TYPE_COLORS[entry.name] || '#64748b' }}
                      />
                      {entry.name}
                    </span>
                    <span className="text-xs font-extrabold text-navy-900">
                      {entry.value} <span className="font-semibold text-slate-400">open</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="dr-card flex min-w-0 flex-col p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="dr-section-title">Shelter occupancy</h2>
              <p className="mt-1 text-xs font-medium text-slate-500">Top open shelters by beds in use</p>
            </div>
            <Link
              to="/app/shelters"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-ocean-600 transition hover:bg-ocean-50"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {dashboard.shelterOccupancy.length === 0 ? (
            <EmptyState title="No open shelters" description="Open a shelter to start tracking occupancy here." className="py-6" />
          ) : (
            <div className="space-y-4">
              {dashboard.shelterOccupancy.map((shelter) => (
                <div key={shelter.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <p className="truncate text-[13px] font-bold text-slate-700">{shelter.name}</p>
                    <p className="shrink-0 text-xs font-extrabold text-navy-900">
                      {shelter.percent}%
                      <span className="ml-1 font-semibold text-slate-400">
                        ({formatNumber(shelter.occupancy)}/{formatNumber(shelter.capacity)})
                      </span>
                    </p>
                  </div>
                  <ProgressBar
                    value={shelter.percent}
                    className="h-2"
                    barClassName={
                      shelter.percent >= 90
                        ? 'bg-rose-500'
                        : shelter.percent >= 80
                        ? 'bg-amber-500'
                        : 'bg-gradient-to-r from-aqua-400 to-ocean-500'
                    }
                  />
                  <p className="mt-1 text-[11px] font-medium text-slate-400">{shelter.zone}</p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
            <span>
              City-wide beds in use:{' '}
              <span className="font-extrabold text-navy-900">{formatNumber(stats.occupancy)}</span> /{' '}
              {formatNumber(stats.totalCapacity)}
            </span>
            <span className="shrink-0 rounded-full bg-aqua-50 px-2.5 py-1 font-bold text-aqua-700">
              {formatNumber(stats.availableBeds)} free
            </span>
          </div>
        </section>
      </div>

      <p className="pb-1 text-center text-[11px] font-medium text-slate-400">
        Snapshot generated {timeAgo(dashboard.meta.generatedAt)} · {dashboard.meta.database === 'memory' ? 'in-memory demo database' : dashboard.meta.database} · Drillora
      </p>
    </div>
  );
}

function StatCard({
  to,
  label,
  value,
  hint,
  icon: Icon,
  tile,
  progress,
  bar,
  delay = 0,
}: {
  to: string;
  label: string;
  value: number | string;
  hint: string;
  icon: LucideIcon;
  tile: string;
  progress: number;
  bar: string;
  delay?: number;
}) {
  return (
    <Link
      to={to}
      className="dr-card dr-card-hover group block p-5 animate-fade-up"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cn('flex h-11 w-11 items-center justify-center rounded-2xl', tile)}>
          <Icon className="h-5 w-5" />
        </span>
        <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ocean-600" />
      </div>
      <p className="mt-4 text-[28px] font-extrabold leading-none tracking-tight text-navy-900">{value}</p>
      <p className="mt-1.5 text-sm font-bold text-slate-700">{label}</p>
      <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500">{hint}</p>
      <ProgressBar value={progress} barClassName={bar} className="mt-3.5 h-1.5" />
    </Link>
  );
}
