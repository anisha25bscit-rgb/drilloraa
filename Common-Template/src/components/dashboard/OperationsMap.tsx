import { useMemo, useState } from 'react';
import { ArrowUpRight, BedDouble, Home, MapPin, ShieldAlert, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Incident, Severity, Shelter } from '../../types';
import { ZONES, getZonePosition } from '../../data/guides';
import { SEVERITY_STYLES, cn, formatNumber } from '../../lib/format';
import { IncidentTypeIcon, SeverityBadge } from '../domain/Badges';

const SEVERITY_RANK: Record<Severity, number> = { Critical: 4, High: 3, Moderate: 2, Low: 1 };

interface OperationsMapProps {
  incidents: Incident[];
  shelters: Shelter[];
}

export function OperationsMap({ incidents, shelters }: OperationsMapProps) {
  const [showIncidents, setShowIncidents] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);

  const unresolved = useMemo(() => incidents.filter((incident) => incident.status !== 'Resolved'), [incidents]);

  const incidentsByZone = useMemo(() => {
    const map = new Map<string, Incident[]>();
    for (const incident of unresolved) {
      const list = map.get(incident.zone) || [];
      list.push(incident);
      map.set(incident.zone, list);
    }
    return map;
  }, [unresolved]);

  const sheltersByZone = useMemo(() => {
    const map = new Map<string, Shelter[]>();
    for (const shelter of shelters) {
      if (shelter.status !== 'Open') continue;
      const list = map.get(shelter.zone) || [];
      list.push(shelter);
      map.set(shelter.zone, list);
    }
    return map;
  }, [shelters]);

  const activeIncidentZones = useMemo(() => {
    return Array.from(incidentsByZone.entries())
      .map(([zone, zoneIncidents]) => {
        const top = [...zoneIncidents].sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])[0];
        return { zone, incidents: zoneIncidents, topSeverity: top.severity, position: getZonePosition(zone) };
      })
      .sort((a, b) => SEVERITY_RANK[b.topSeverity] - SEVERITY_RANK[a.topSeverity]);
  }, [incidentsByZone]);

  const shelterZones = useMemo(() => {
    return Array.from(sheltersByZone.entries())
      .map(([zone, zoneShelters]) => {
        const available = zoneShelters.reduce((sum, item) => sum + Math.max(0, item.capacity - item.occupancy), 0);
        return { zone, shelters: zoneShelters, available, position: getZonePosition(zone) };
      })
      .sort((a, b) => b.available - a.available);
  }, [sheltersByZone]);

  const markedZones = useMemo(() => {
    const set = new Set<string>();
    if (showIncidents) activeIncidentZones.forEach((entry) => set.add(entry.zone));
    if (showShelters) shelterZones.forEach((entry) => set.add(entry.zone));
    return set;
  }, [activeIncidentZones, shelterZones, showIncidents, showShelters]);

  const selectedIncidents = selectedZone ? incidentsByZone.get(selectedZone) || [] : [];
  const selectedShelters = selectedZone ? sheltersByZone.get(selectedZone) || [] : [];
  const selectedAvailable = selectedShelters.reduce((sum, item) => sum + Math.max(0, item.capacity - item.occupancy), 0);

  return (
    <section className="dr-card overflow-hidden">
      <div className="flex flex-col gap-3 px-5 pb-4 pt-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ocean-50 text-ocean-600">
              <MapPin className="h-4 w-4" />
            </span>
            <h2 className="dr-section-title">Operations map</h2>
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">Live incident and shelter footprint across Chennai zones</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowIncidents((value) => !value)}
            className={cn('dr-chip', showIncidents && 'border-transparent bg-ocean-600 text-white shadow-sm hover:border-transparent hover:text-white')}
            aria-pressed={showIncidents}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Incidents
            <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-extrabold', showIncidents ? 'bg-white/20' : 'bg-slate-100 text-slate-500')}>
              {unresolved.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowShelters((value) => !value)}
            className={cn('dr-chip', showShelters && 'border-transparent bg-aqua-600 text-white shadow-sm hover:border-transparent hover:text-white')}
            aria-pressed={showShelters}
          >
            <Home className="h-3.5 w-3.5" />
            Shelters
            <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-extrabold', showShelters ? 'bg-white/20' : 'bg-slate-100 text-slate-500')}>
              {shelters.filter((shelter) => shelter.status === 'Open').length}
            </span>
          </button>
        </div>
      </div>

      <div className="relative isolate overflow-hidden border-y border-slate-100 bg-gradient-to-br from-[#eaf3ff] via-[#f4f9ff] to-[#e8fbf8]">
        <div className="relative aspect-[5/4] w-full sm:aspect-[16/9]">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="om-sea" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#bfe3ff" />
                <stop offset="0.55" stopColor="#9ed6fb" />
                <stop offset="1" stopColor="#7cc9f2" />
              </linearGradient>
              <linearGradient id="om-land" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f7fbff" />
                <stop offset="1" stopColor="#e8f7f3" />
              </linearGradient>
              <pattern id="om-waves" width="8" height="8" patternUnits="userSpaceOnUse">
                <path d="M0 4c1.2-1.2 2.3-1.2 3.5 0s2.3 1.2 3.5 0" fill="none" stroke="#ffffff" strokeOpacity=".5" strokeWidth=".45" />
              </pattern>
              <pattern id="om-blocks" width="6" height="6" patternUnits="userSpaceOnUse">
                <rect x="0.6" y="0.6" width="4.6" height="4.6" rx="1.1" fill="#64748b" fillOpacity=".055" />
              </pattern>
            </defs>

            <rect width="100" height="100" fill="url(#om-land)" />
            <rect width="100" height="100" fill="url(#om-blocks)" opacity=".9" />

            <path d="M0 0H72C68 8 72 15 67 23C62 31 64 39 61 47C58 55 63 63 67 71C71 79 68 88 76 100H0Z" fill="url(#om-land)" />
            <path
              d="M76 0C70 8 74 16 70 24C66 32 67 40 64 48C61 56 66 64 70 72C74 80 70 88 78 100H100V0Z"
              fill="url(#om-sea)"
            />
            <path
              d="M76 0C70 8 74 16 70 24C66 32 67 40 64 48C61 56 66 64 70 72C74 80 70 88 78 100"
              fill="none"
              stroke="#fff7e6"
              strokeWidth="3.2"
              opacity=".9"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M76 0C70 8 74 16 70 24C66 32 67 40 64 48C61 56 66 64 70 72C74 80 70 88 78 100H100V0Z"
              fill="url(#om-waves)"
              opacity=".75"
            />
            <path
              d="M76 0C70 8 74 16 70 24C66 32 67 40 64 48C61 56 66 64 70 72C74 80 70 88 78 100"
              fill="none"
              stroke="#7cc9f2"
              strokeWidth="1.1"
              strokeDasharray="2 3"
              opacity=".8"
              vectorEffect="non-scaling-stroke"
            />

            <path d="M0 33C16 30 26 40 39 41C51 42 57 37 64 41" fill="none" stroke="#9bd6f8" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".9" />
            <path d="M8 63C22 58 36 65 50 63C58 61 66 65 71 68" fill="none" stroke="#9bd6f8" strokeWidth="1.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".8" />

            <ellipse cx="44" cy="30" rx="8" ry="3.2" fill="#d3f3ea" opacity=".8" transform="rotate(-14 44 30)" />
            <ellipse cx="30" cy="70" rx="7" ry="2.8" fill="#d3f3ea" opacity=".8" transform="rotate(18 30 70)" />
            <ellipse cx="52" cy="54" rx="5" ry="2.2" fill="#d3f3ea" opacity=".75" transform="rotate(-8 52 54)" />

            <g fill="none" strokeLinecap="round">
              <g stroke="#b9d4f2" strokeWidth="3.4" vectorEffect="non-scaling-stroke">
                <path d="M14 26C28 36 40 55 30 84" />
                <path d="M37 47C49 58 55 72 67 92" />
                <path d="M17 54C30 47 45 43 62 45" />
              </g>
              <g stroke="#ffffff" strokeWidth="2.1" vectorEffect="non-scaling-stroke">
                <path d="M14 26C28 36 40 55 30 84" />
                <path d="M37 47C49 58 55 72 67 92" />
                <path d="M17 54C30 47 45 43 62 45" />
              </g>
              <g stroke="#8fbfec" strokeWidth=".45" strokeDasharray="1.2 1.8" vectorEffect="non-scaling-stroke" opacity=".8">
                <path d="M14 26C28 36 40 55 30 84" />
                <path d="M37 47C49 58 55 72 67 92" />
                <path d="M17 54C30 47 45 43 62 45" />
              </g>
              <g stroke="#c9dff6" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
                <path d="M4 42C20 44 28 50 38 56C46 61 54 62 63 61" />
                <path d="M22 17C34 22 48 24 64 30" />
                <path d="M24 91C36 85 48 82 64 80" />
                <path d="M52 12C54 26 57 38 62 54" />
              </g>
            </g>

            <text
              x="88"
              y="26"
              fill="#1c66e3"
              fillOpacity=".55"
              fontSize="2.1"
              fontWeight="800"
              letterSpacing=".5em"
              transform="rotate(90 88 26)"
            >
              BAY OF BENGAL
            </text>
            <g fill="#ffffff" fillOpacity=".65">
              <path d="M84 78c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0" fill="none" stroke="#ffffff" strokeWidth=".6" strokeLinecap="round" />
              <path d="M80 85c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0" fill="none" stroke="#ffffff" strokeWidth=".6" strokeLinecap="round" />
              <circle cx="86" cy="15" r=".5" />
              <circle cx="92" cy="58" r=".4" />
            </g>
          </svg>

          {ZONES.map((zone) => {
            if (markedZones.has(zone)) return null;
            const pos = getZonePosition(zone);
            return (
              <div
                key={`base-${zone}`}
                className="pointer-events-none absolute hidden -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 sm:flex"
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                <span className="whitespace-nowrap text-[9px] font-semibold text-slate-400">{zone}</span>
              </div>
            );
          })}

          {showShelters &&
            shelterZones.map((entry) => {
              const pos = entry.position;
              const isSelected = selectedZone === entry.zone;
              return (
                <button
                  key={`shelter-${entry.zone}`}
                  type="button"
                  onClick={() => setSelectedZone(isSelected ? null : entry.zone)}
                  className={cn(
                    'group absolute z-10 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-white bg-aqua-500 text-white shadow-md transition duration-200 hover:scale-110 hover:bg-aqua-600 focus:outline-none focus-visible:ring-4 focus-visible:ring-aqua-400/30',
                    isSelected ? 'scale-110 ring-4 ring-aqua-400/40' : ''
                  )}
                  style={{ left: `calc(${pos.x}% + 18px)`, top: `calc(${pos.y}% + 16px)` }}
                  aria-label={`${entry.zone}: ${entry.shelters.length} open shelter${entry.shelters.length === 1 ? '' : 's'}, ${entry.available} beds available`}
                  title={`${entry.zone} · ${entry.shelters.length} shelter(s) · ${entry.available} beds free`}
                >
                  <Home className="h-3 w-3" strokeWidth={2.6} />
                </button>
              );
            })}

          {showIncidents &&
            activeIncidentZones.map((entry) => {
              const pos = entry.position;
              const isSelected = selectedZone === entry.zone;
              const severityStyle = SEVERITY_STYLES[entry.topSeverity];
              return (
                <button
                  key={`incident-${entry.zone}`}
                  type="button"
                  onClick={() => setSelectedZone(isSelected ? null : entry.zone)}
                  className="group absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center focus:outline-none"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  aria-label={`${entry.zone}: ${entry.incidents.length} active incident${entry.incidents.length === 1 ? '' : 's'}, highest severity ${entry.topSeverity}`}
                >
                  <span className="relative flex items-center justify-center">
                    <span
                      className={cn('absolute inline-flex h-9 w-9 rounded-full opacity-30 animate-ping', severityStyle.dot)}
                      style={{ animationDuration: entry.topSeverity === 'Critical' ? '1.8s' : '2.8s' }}
                    />
                    <span
                      className={cn(
                        'relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-white shadow-lg transition duration-200 group-hover:scale-110',
                        isSelected ? 'ring-4 ring-ocean-400/40' : ''
                      )}
                      style={{ backgroundColor: severityStyle.hex }}
                    >
                      <IncidentTypeIcon type={entry.incidents[0].type} className="h-4 w-4" />
                    </span>
                    {entry.incidents.length > 1 && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-navy-900 px-1 text-[10px] font-extrabold text-white">
                        {entry.incidents.length}
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      'mt-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm backdrop-blur transition',
                      isSelected ? 'bg-navy-900 text-white' : 'bg-white/90 text-slate-700 group-hover:bg-white'
                    )}
                  >
                    {entry.zone}
                  </span>
                </button>
              );
            })}
        </div>

        <div className="pointer-events-none absolute left-4 top-4 hidden flex-col gap-1.5 rounded-2xl border border-white/70 bg-white/80 px-3 py-2.5 text-[10px] font-semibold text-slate-600 shadow-sm backdrop-blur sm:flex">
          <span className="mb-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Severity</span>
          {(['Critical', 'High', 'Moderate'] as Severity[]).map((level) => (
            <span key={level} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: SEVERITY_STYLES[level].hex }} />
              {level}
            </span>
          ))}
          <span className="mt-0.5 flex items-center gap-1.5 border-t border-slate-200/80 pt-1.5">
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-md bg-aqua-500 text-white">
              <Home className="h-2 w-2" />
            </span>
            Open shelter
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        {selectedZone ? (
          <>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ocean-50 text-ocean-600">
                  <MapPin className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-extrabold text-navy-900">{selectedZone}</h3>
                <span className="text-xs font-medium text-slate-500">
                  {selectedIncidents.length} active incident{selectedIncidents.length === 1 ? '' : 's'} ·{' '}
                  {selectedShelters.length} open shelter{selectedShelters.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {selectedIncidents.slice(0, 2).map((incident) => (
                  <span
                    key={incident.id}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <SeverityBadge severity={incident.severity} className="!px-2 !py-0.5 !text-[10px]" />
                    <span className="truncate max-w-[190px]">{incident.title}</span>
                  </span>
                ))}
                {selectedShelters.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-aqua-200 bg-aqua-50 px-2.5 py-1.5 text-xs font-bold text-aqua-700">
                    <BedDouble className="h-3.5 w-3.5" />
                    {formatNumber(selectedAvailable)} beds free
                  </span>
                )}
                {selectedIncidents.length === 0 && selectedShelters.length === 0 && (
                  <span className="text-xs font-medium text-slate-500">No active incidents or open shelters reported here right now.</span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link to="/app/incidents" className="dr-btn-secondary !rounded-xl !px-3 !py-2 !text-xs">
                Incidents <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/app/shelters" className="dr-btn-secondary !rounded-xl !px-3 !py-2 !text-xs">
                Shelters <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Users className="h-4 w-4" />
            </span>
            Tap any zone marker to inspect incidents and open shelters in that area.
            <span className="hidden items-center gap-1 font-semibold text-ocean-600 lg:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-ocean-500" /> Live data
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
