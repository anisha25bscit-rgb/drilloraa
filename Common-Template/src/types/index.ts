export type Role = 'admin' | 'responder' | 'volunteer' | 'citizen';

export interface ChecklistItem {
  id: string;
  label: string;
  category: string;
  done: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  location?: string;
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt?: string;
}

export type Severity = 'Critical' | 'High' | 'Moderate' | 'Low';
export type IncidentStatus = 'Active' | 'Monitoring' | 'Contained' | 'Resolved';
export type IncidentType =
  | 'Flood'
  | 'Cyclone'
  | 'Fire'
  | 'Earthquake'
  | 'Landslide'
  | 'Heatwave'
  | 'Chemical'
  | 'Storm'
  | 'Other';

export interface IncidentTeamRef {
  id: string;
  name: string;
  type: string;
  status: string;
  leader: string;
}

export interface Incident {
  id: string;
  title: string;
  type: IncidentType;
  severity: Severity;
  status: IncidentStatus;
  zone: string;
  location: string;
  description: string;
  affectedPeople: number;
  reportedByName: string;
  assignedTeams: IncidentTeamRef[];
  createdAt: string;
  updatedAt: string;
}

export type ShelterStatus = 'Open' | 'Closed';

export interface Shelter {
  id: string;
  name: string;
  zone: string;
  address: string;
  capacity: number;
  occupancy: number;
  amenities: string[];
  contact: string;
  status: ShelterStatus;
  managedBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Reservation {
  id: string;
  shelter: Pick<Shelter, 'id' | 'name' | 'zone' | 'address' | 'contact' | 'capacity' | 'occupancy' | 'status'>;
  partySize: number;
  status: 'Reserved' | 'Cancelled';
  createdAt: string;
}

export type ResourceCategory = 'Food' | 'Water' | 'Medical' | 'Shelter' | 'Rescue' | 'Sanitation';

export interface Resource {
  id: string;
  name: string;
  category: ResourceCategory;
  quantity: number;
  unit: string;
  zone: string;
  minThreshold: number;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type RequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface ResourceRequest {
  id: string;
  resource: Pick<Resource, 'id' | 'name' | 'category' | 'unit' | 'zone' | 'quantity' | 'minThreshold'>;
  requestedBy: Pick<User, 'id' | 'name' | 'email' | 'role'>;
  quantity: number;
  note: string;
  status: RequestStatus;
  reviewedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export type TeamStatus = 'Available' | 'Deployed' | 'Standby' | 'Off Duty';
export type TeamType = 'Rescue' | 'Medical' | 'Fire & Hazard' | 'Engineering' | 'Logistics' | 'Volunteer';

export interface Team {
  id: string;
  name: string;
  type: TeamType;
  status: TeamStatus;
  leader: string;
  members: number;
  base: string;
  contact: string;
  skills: string[];
  assignedIncident: { id: string; title: string; severity: Severity; status: IncidentStatus; zone: string; type: IncidentType } | null;
  createdAt: string;
  updatedAt?: string;
}

export type DrillType = 'Evacuation' | 'First Aid' | 'Cyclone Preparedness' | 'Fire Safety' | 'Flood Response';

export interface Drill {
  id: string;
  title: string;
  type: DrillType;
  description: string;
  zone: string;
  date: string;
  durationMins: number;
  host: string;
  capacity: number;
  baseAttendees?: number;
  attendeeCount: number;
  joined: boolean;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  type: 'incident' | 'shelter' | 'resource' | 'team' | 'drill' | 'auth' | 'system';
  action: string;
  message: string;
  actorName: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
  createdAt: string;
}

export interface DashboardStats {
  activeIncidents: number;
  criticalIncidents: number;
  totalIncidents: number;
  resolvedIncidents: number;
  openShelters: number;
  totalShelters: number;
  totalCapacity: number;
  occupancy: number;
  availableBeds: number;
  shelterUsagePct: number;
  availableTeams: number;
  deployedTeams: number;
  totalTeams: number;
  totalPersonnel: number;
  totalResources: number;
  lowStockResources: number;
  outOfStockResources: number;
  resourceHealthPct: number;
  pendingRequests: number;
}

export interface NameValue {
  name: string;
  value: number;
}

export interface DashboardData {
  stats: DashboardStats;
  resilienceScore: number;
  resilienceLabel: string;
  readiness: {
    shelter: number;
    teams: number;
    supplies: number;
  };
  incidentsByType: NameValue[];
  incidentsBySeverity: NameValue[];
  shelterOccupancy: Array<{
    id: string;
    name: string;
    zone: string;
    capacity: number;
    occupancy: number;
    percent: number;
  }>;
  recentIncidents: Incident[];
  activity: ActivityItem[];
  meta: {
    generatedAt: string;
    database: string;
  };
}

export interface AuthResponse {
  token: string;
  user: User;
}
