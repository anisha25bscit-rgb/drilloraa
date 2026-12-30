import type {
  ActivityItem,
  IncidentStatus,
  IncidentType,
  RequestStatus,
  Resource,
  Role,
  Severity,
  Shelter,
  TeamStatus,
  TeamType,
} from '../types';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.round(value));
}

export function compactNumber(value: number): string {
  if (value >= 100000) return `${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
  if (value >= 1000) return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  return formatNumber(value);
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  return formatDate(iso);
}

export function formatDate(iso: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', options || { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function formatDateTime(iso: string | Date): string {
  return formatDate(iso, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function formatTime(iso: string | Date): string {
  return formatDate(iso, { hour: 'numeric', minute: '2-digit' });
}

export function formatDayBadge(iso: string): { day: string; month: string; weekday: string } {
  const date = new Date(iso);
  return {
    day: formatDate(date, { day: '2-digit' }),
    month: formatDate(date, { month: 'short' }).toUpperCase(),
    weekday: formatDate(date, { weekday: 'short' }),
  };
}

export function toDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}`;
}

export function roleLabel(role: Role | string): string {
  switch (role) {
    case 'admin':
      return 'Emergency Admin';
    case 'responder':
      return 'Response Coordinator';
    case 'volunteer':
      return 'Community Volunteer';
    default:
      return 'Community Member';
  }
}

export function isManagerRole(role: Role | undefined | null): boolean {
  return role === 'admin' || role === 'responder';
}

export const SEVERITY_STYLES: Record<
  Severity,
  { badge: string; dot: string; text: string; soft: string; border: string; hex: string }
> = {
  Critical: {
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
    dot: 'bg-rose-500',
    text: 'text-rose-600',
    soft: 'bg-rose-50',
    border: 'border-rose-400',
    hex: '#e11d48',
  },
  High: {
    badge: 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200',
    dot: 'bg-orange-500',
    text: 'text-orange-600',
    soft: 'bg-orange-50',
    border: 'border-orange-400',
    hex: '#f97316',
  },
  Moderate: {
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
    dot: 'bg-amber-500',
    text: 'text-amber-600',
    soft: 'bg-amber-50',
    border: 'border-amber-400',
    hex: '#f59e0b',
  },
  Low: {
    badge: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
    dot: 'bg-sky-500',
    text: 'text-sky-600',
    soft: 'bg-sky-50',
    border: 'border-sky-400',
    hex: '#0ea5e9',
  },
};

export const INCIDENT_STATUS_STYLES: Record<IncidentStatus, { badge: string; dot: string }> = {
  Active: { badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200', dot: 'bg-rose-500' },
  Monitoring: { badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200', dot: 'bg-amber-500' },
  Contained: { badge: 'bg-ocean-50 text-ocean-700 ring-1 ring-inset ring-ocean-200', dot: 'bg-ocean-500' },
  Resolved: { badge: 'bg-aqua-50 text-aqua-700 ring-1 ring-inset ring-aqua-200', dot: 'bg-aqua-500' },
};

export const TEAM_STATUS_STYLES: Record<TeamStatus, { badge: string; dot: string; accent: string }> = {
  Available: {
    badge: 'bg-aqua-50 text-aqua-700 ring-1 ring-inset ring-aqua-200',
    dot: 'bg-aqua-500',
    accent: 'from-aqua-500 to-aqua-600',
  },
  Deployed: {
    badge: 'bg-ocean-50 text-ocean-700 ring-1 ring-inset ring-ocean-200',
    dot: 'bg-ocean-500',
    accent: 'from-ocean-500 to-ocean-700',
  },
  Standby: {
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
    dot: 'bg-amber-500',
    accent: 'from-amber-400 to-amber-500',
  },
  'Off Duty': {
    badge: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
    dot: 'bg-slate-400',
    accent: 'from-slate-400 to-slate-500',
  },
};

export const REQUEST_STATUS_STYLES: Record<RequestStatus, string> = {
  Pending: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  Approved: 'bg-aqua-50 text-aqua-700 ring-1 ring-inset ring-aqua-200',
  Rejected: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
  Cancelled: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
};

export const INCIDENT_TYPES: IncidentType[] = [
  'Flood',
  'Cyclone',
  'Fire',
  'Earthquake',
  'Landslide',
  'Heatwave',
  'Chemical',
  'Storm',
  'Other',
];

export const INCIDENT_TYPE_COLORS: Record<string, string> = {
  Flood: '#1c66e3',
  Cyclone: '#14b4ae',
  Fire: '#f97316',
  Earthquake: '#8b5cf6',
  Landslide: '#a16207',
  Heatwave: '#f59e0b',
  Chemical: '#ec4899',
  Storm: '#0ea5e9',
  Other: '#64748b',
};

export const TEAM_TYPE_ACCENTS: Record<TeamType, { tile: string; icon: string }> = {
  Rescue: { tile: 'bg-ocean-50 text-ocean-600', icon: 'text-ocean-600' },
  Medical: { tile: 'bg-rose-50 text-rose-600', icon: 'text-rose-600' },
  'Fire & Hazard': { tile: 'bg-orange-50 text-orange-600', icon: 'text-orange-600' },
  Engineering: { tile: 'bg-violet-50 text-violet-600', icon: 'text-violet-600' },
  Logistics: { tile: 'bg-amber-50 text-amber-600', icon: 'text-amber-600' },
  Volunteer: { tile: 'bg-aqua-50 text-aqua-700', icon: 'text-aqua-700' },
};

export interface ShelterAvailability {
  label: string;
  tone: 'open' | 'almost' | 'full' | 'closed';
  badge: string;
  bar: string;
  available: number;
  percent: number;
}

export function getShelterAvailability(shelter: Pick<Shelter, 'status' | 'capacity' | 'occupancy'>): ShelterAvailability {
  const available = Math.max(0, shelter.capacity - shelter.occupancy);
  const percent = shelter.capacity > 0 ? Math.min(100, Math.round((shelter.occupancy / shelter.capacity) * 100)) : 0;
  if (shelter.status === 'Closed') {
    return {
      label: 'Closed',
      tone: 'closed',
      badge: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
      bar: 'bg-slate-300',
      available,
      percent,
    };
  }
  if (available <= 0) {
    return {
      label: 'Full',
      tone: 'full',
      badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
      bar: 'bg-rose-500',
      available,
      percent: 100,
    };
  }
  if (percent >= 85) {
    return {
      label: 'Almost full',
      tone: 'almost',
      badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
      bar: 'bg-amber-500',
      available,
      percent,
    };
  }
  return {
    label: 'Open',
    tone: 'open',
    badge: 'bg-aqua-50 text-aqua-700 ring-1 ring-inset ring-aqua-200',
    bar: 'bg-gradient-to-r from-aqua-400 to-ocean-500',
    available,
    percent,
  };
}

export function getResourceStatus(resource: Pick<Resource, 'quantity' | 'minThreshold'>): {
  label: 'In stock' | 'Low stock' | 'Out of stock';
  badge: string;
  bar: string;
} {
  if (resource.quantity <= 0) {
    return {
      label: 'Out of stock',
      badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
      bar: 'bg-rose-500',
    };
  }
  if (resource.quantity <= resource.minThreshold) {
    return {
      label: 'Low stock',
      badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
      bar: 'bg-amber-500',
    };
  }
  return {
    label: 'In stock',
    badge: 'bg-aqua-50 text-aqua-700 ring-1 ring-inset ring-aqua-200',
    bar: 'bg-gradient-to-r from-aqua-400 to-ocean-500',
  };
}

export const ACTIVITY_STYLES: Record<ActivityItem['severity'], { tile: string; dot: string }> = {
  info: { tile: 'bg-ocean-50 text-ocean-600', dot: 'bg-ocean-500' },
  success: { tile: 'bg-aqua-50 text-aqua-700', dot: 'bg-aqua-500' },
  warning: { tile: 'bg-amber-50 text-amber-600', dot: 'bg-amber-500' },
  danger: { tile: 'bg-rose-50 text-rose-600', dot: 'bg-rose-500' },
};

export const CHECKLIST_CATEGORY_STYLES: Record<string, string> = {
  'Emergency Kit': 'bg-ocean-50 text-ocean-700',
  'Family Plan': 'bg-aqua-50 text-aqua-700',
  Training: 'bg-violet-50 text-violet-700',
  Personal: 'bg-amber-50 text-amber-700',
};

export function greetingForNow(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
