import {
  Activity,
  AlertTriangle,
  CloudLightning,
  Flame,
  FlaskConical,
  Mountain,
  Sun,
  Waves,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import {
  INCIDENT_STATUS_STYLES,
  REQUEST_STATUS_STYLES,
  SEVERITY_STYLES,
  TEAM_STATUS_STYLES,
  cn,
} from '../../lib/format';
import type { IncidentStatus, IncidentType, RequestStatus, Severity, TeamStatus } from '../../types';

const INCIDENT_TYPE_ICONS: Record<IncidentType, LucideIcon> = {
  Flood: Waves,
  Cyclone: Wind,
  Fire: Flame,
  Earthquake: Activity,
  Landslide: Mountain,
  Heatwave: Sun,
  Chemical: FlaskConical,
  Storm: CloudLightning,
  Other: AlertTriangle,
};

export function IncidentTypeIcon({ type, className }: { type: IncidentType; className?: string }) {
  const Icon = INCIDENT_TYPE_ICONS[type] || AlertTriangle;
  return <Icon className={className} aria-hidden="true" />;
}

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  const style = SEVERITY_STYLES[severity] || SEVERITY_STYLES.Moderate;
  return (
    <span className={cn('dr-badge', style.badge, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />
      {severity}
    </span>
  );
}

export function IncidentStatusBadge({ status, className }: { status: IncidentStatus; className?: string }) {
  const style = INCIDENT_STATUS_STYLES[status] || INCIDENT_STATUS_STYLES.Active;
  return (
    <span className={cn('dr-badge', style.badge, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />
      {status}
    </span>
  );
}

export function TeamStatusBadge({ status, className }: { status: TeamStatus; className?: string }) {
  const style = TEAM_STATUS_STYLES[status] || TEAM_STATUS_STYLES['Off Duty'];
  return (
    <span className={cn('dr-badge', style.badge, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />
      {status}
    </span>
  );
}

export function RequestStatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  return (
    <span className={cn('dr-badge', REQUEST_STATUS_STYLES[status] || REQUEST_STATUS_STYLES.Pending, className)}>
      {status}
    </span>
  );
}
