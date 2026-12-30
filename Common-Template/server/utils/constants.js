export const ROLES = ['admin', 'responder', 'volunteer', 'citizen'];
export const MANAGER_ROLES = ['admin', 'responder'];

export const INCIDENT_TYPES = [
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

export const SEVERITIES = ['Critical', 'High', 'Moderate', 'Low'];
export const INCIDENT_STATUSES = ['Active', 'Monitoring', 'Contained', 'Resolved'];

export const RESOURCE_CATEGORIES = ['Food', 'Water', 'Medical', 'Shelter', 'Rescue', 'Sanitation'];
export const TEAM_TYPES = ['Rescue', 'Medical', 'Fire & Hazard', 'Engineering', 'Logistics', 'Volunteer'];
export const TEAM_STATUSES = ['Available', 'Deployed', 'Standby', 'Off Duty'];
export const DRILL_TYPES = ['Evacuation', 'First Aid', 'Cyclone Preparedness', 'Fire Safety', 'Flood Response'];
export const ZONES = [
  'Marina Coast',
  'Egmore',
  'T Nagar',
  'Kotturpuram',
  'Adyar',
  'Guindy',
  'Velachery',
  'Perungudi',
  'OMR',
  'Tambaram',
  'Sriperumbudur',
];

export const DEFAULT_CHECKLIST = [
  { id: 'kit-water', label: 'Store 3 days of drinking water for the family', category: 'Emergency Kit', done: false },
  { id: 'kit-food', label: 'Pack non-perishable food and a manual can opener', category: 'Emergency Kit', done: false },
  { id: 'kit-docs', label: 'Keep ID proofs, insurance and emergency contacts in a waterproof pouch', category: 'Emergency Kit', done: false },
  { id: 'kit-meds', label: 'Prepare a first-aid kit with 7 days of personal medicines', category: 'Emergency Kit', done: false },
  { id: 'plan-family', label: 'Agree on a family meeting point and out-of-town contact', category: 'Family Plan', done: false },
  { id: 'plan-evac', label: 'Learn the two nearest evacuation routes from your home', category: 'Family Plan', done: false },
  { id: 'plan-shelter', label: 'Save the nearest shelter and control room numbers on your phone', category: 'Family Plan', done: false },
  { id: 'plan-drill', label: 'Attend at least one community preparedness drill this season', category: 'Training', done: false },
];
