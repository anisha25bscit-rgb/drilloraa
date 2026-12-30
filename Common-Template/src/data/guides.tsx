import {
  Droplets,
  Flame,
  HeartPulse,
  Sun,
  TrendingUp,
  Wind,
  type LucideIcon,
} from 'lucide-react';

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

export const ZONE_OPTIONS = [...ZONES, 'Other'];

export const ZONE_POSITIONS: Record<string, { x: number; y: number }> = {
  Sriperumbudur: { x: 17, y: 32 },
  Egmore: { x: 43, y: 20 },
  'Marina Coast': { x: 54, y: 28 },
  'T Nagar': { x: 36, y: 42 },
  Kotturpuram: { x: 47, y: 50 },
  Guindy: { x: 36, y: 57 },
  Adyar: { x: 53, y: 60 },
  Velachery: { x: 42, y: 73 },
  Perungudi: { x: 55, y: 72 },
  OMR: { x: 63, y: 83 },
  Tambaram: { x: 24, y: 84 },
};

export function getZonePosition(zone: string): { x: number; y: number } {
  if (ZONE_POSITIONS[zone]) return ZONE_POSITIONS[zone];
  let hash = 0;
  for (let i = 0; i < zone.length; i += 1) hash = (hash * 31 + zone.charCodeAt(i)) % 9973;
  return { x: 28 + (hash % 28), y: 30 + ((hash * 7) % 42) };
}

export interface Guide {
  id: string;
  title: string;
  tagline: string;
  readTime: string;
  icon: LucideIcon;
  tile: string;
  accent: string;
  tint: string;
  sections: Array<{ heading: string; points: string[] }>;
}

export const GUIDES: Guide[] = [
  {
    id: 'flood',
    title: 'Flood Safety',
    tagline: 'Protect your family before, during and after rising water.',
    readTime: '3 min read',
    icon: Droplets,
    tile: 'from-ocean-500 to-ocean-700',
    accent: 'text-ocean-600',
    tint: 'bg-ocean-50',
    sections: [
      {
        heading: 'Before the water rises',
        points: [
          'Move important documents, electronics and medicines to the highest floor.',
          'Keep a go-bag with water, dry food, a torch, a whistle and a power bank ready.',
          'Know two safe routes to the nearest shelter and avoid underpasses on both.',
        ],
      },
      {
        heading: 'During a flood',
        points: [
          'Never walk, swim or drive through moving water — just 15 cm can knock you down.',
          'Switch off electricity at the mains if it is safe to reach the switch.',
          'Follow official alerts and evacuate early when asked; do not wait for the last call.',
        ],
      },
      {
        heading: 'After the flood',
        points: [
          'Boil or treat drinking water until authorities confirm it is safe.',
          'Wear boots and gloves while cleaning silt and discard food touched by floodwater.',
          'Photograph damage for insurance and report broken roads or live wires to the control room.',
        ],
      },
    ],
  },
  {
    id: 'cyclone',
    title: 'Cyclone Readiness',
    tagline: 'Stay indoors, stay informed and secure your home early.',
    readTime: '3 min read',
    icon: Wind,
    tile: 'from-aqua-500 to-ocean-600',
    accent: 'text-aqua-700',
    tint: 'bg-aqua-50',
    sections: [
      {
        heading: 'As a cyclone approaches',
        points: [
          'Tape large window panes, clear balconies and move potted plants indoors.',
          'Charge phones and power banks; store extra drinking water in clean containers.',
          'Keep your emergency kit, ID proof and a battery radio within easy reach.',
        ],
      },
      {
        heading: 'During the storm',
        points: [
          'Stay away from windows and glass doors; shelter in the strongest interior room.',
          'Remember the eye of the storm brings a deceptive calm — do not go outside until the all-clear.',
          'If evacuation is ordered, switch off utilities and leave immediately with your go-bag.',
        ],
      },
      {
        heading: 'After landfall',
        points: [
          'Avoid fallen power lines, dangling cables and damaged trees.',
          'Use SMS or messaging apps instead of voice calls to keep networks free for rescue teams.',
          'Check on elderly and differently-abled neighbours and share verified information only.',
        ],
      },
    ],
  },
  {
    id: 'earthquake',
    title: 'Earthquake Response',
    tagline: 'Drop, Cover and Hold On — the right reflex saves lives.',
    readTime: '2 min read',
    icon: TrendingUp,
    tile: 'from-violet-500 to-ocean-600',
    accent: 'text-violet-600',
    tint: 'bg-violet-50',
    sections: [
      {
        heading: 'The moment shaking starts',
        points: [
          'Drop to your hands and knees before the shaking knocks you down.',
          'Cover your head and neck under a sturdy table; if none is nearby, crouch by an interior wall.',
          'Hold on until the shaking stops — be ready for aftershocks.',
        ],
      },
      {
        heading: 'What to avoid',
        points: [
          'Do not run outside while the ground is shaking; falling debris causes most injuries.',
          'Stay away from windows, mirrors, tall shelves, fans and hanging lights.',
          'Never use an elevator during or immediately after an earthquake.',
        ],
      },
      {
        heading: 'Once the shaking stops',
        points: [
          'Check for injuries and safely extinguish small fires; switch off gas if you smell a leak.',
          'Expect aftershocks and move to an open, clear area away from damaged buildings.',
          'Use a torch — not matches or lighters — and follow official instructions.',
        ],
      },
    ],
  },
  {
    id: 'fire',
    title: 'Home Fire Safety',
    tagline: 'Prevent fires, escape fast and call for help early.',
    readTime: '2 min read',
    icon: Flame,
    tile: 'from-orange-500 to-rose-500',
    accent: 'text-orange-600',
    tint: 'bg-orange-50',
    sections: [
      {
        heading: 'Prevent it',
        points: [
          'Never leave cooking unattended and keep flammable cloths away from the stove.',
          'Check wiring and gas hoses regularly; avoid overloading extension boards.',
          'Keep a working fire extinguisher and a smoke alarm on every level if possible.',
        ],
      },
      {
        heading: 'If a fire starts',
        points: [
          'Raise the alarm, get everyone out first, then call 101 or 112 from a safe place.',
          'Stay low under smoke and feel doors before opening them; use the stairs, never the lift.',
          'Only use an extinguisher on a small, contained fire — never turn your back on it.',
        ],
      },
      {
        heading: 'If your clothes catch fire',
        points: [
          'Stop immediately, drop to the ground and cover your face with your hands.',
          'Roll over and over until the flames are smothered.',
          'Cool burns with clean running water for at least 10 minutes and seek medical care.',
        ],
      },
    ],
  },
  {
    id: 'heatwave',
    title: 'Heatwave Care',
    tagline: 'Spot heat illness early and keep cool when temperatures soar.',
    readTime: '2 min read',
    icon: Sun,
    tile: 'from-amber-400 to-orange-500',
    accent: 'text-amber-600',
    tint: 'bg-amber-50',
    sections: [
      {
        heading: 'Stay cool and hydrated',
        points: [
          'Drink water regularly — do not wait until you feel thirsty.',
          'Avoid outdoor work between 11 am and 4 pm; take shade breaks every 30 minutes.',
          'Wear loose, light-coloured cotton clothes and keep windows shaded during the day.',
        ],
      },
      {
        heading: 'Look out for others',
        points: [
          'Check on infants, elderly people, pregnant women and anyone living alone.',
          'Never leave children or pets inside a parked vehicle, even for a minute.',
          'Keep extra water outside for birds and street animals.',
        ],
      },
      {
        heading: 'Warning signs',
        points: [
          'Heat exhaustion: heavy sweating, weakness, dizziness, nausea and cold clammy skin.',
          'Heat stroke: hot skin, confusion, fainting or a temperature above 103°F — this is an emergency.',
          'Move the person to shade, cool with wet cloths and call 108 immediately for heat stroke.',
        ],
      },
    ],
  },
  {
    id: 'first-aid',
    title: 'First Aid Essentials',
    tagline: 'Simple skills that can stabilise a person until help arrives.',
    readTime: '3 min read',
    icon: HeartPulse,
    tile: 'from-rose-500 to-pink-500',
    accent: 'text-rose-600',
    tint: 'bg-rose-50',
    sections: [
      {
        heading: 'Bleeding and wounds',
        points: [
          'Apply firm direct pressure with a clean cloth and do not remove the first cloth if it soaks.',
          'Elevate the injured limb if possible and keep pressing until bleeding stops.',
          'For severe bleeding, call 108 immediately and keep the person warm and calm.',
        ],
      },
      {
        heading: 'Burns and fractures',
        points: [
          'Cool burns with clean running water for 10–15 minutes; never apply ice, oil or toothpaste.',
          'Do not pop blisters and cover the burn loosely with a clean, non-fluffy cloth.',
          'For suspected fractures, immobilise the limb with a splint and avoid moving the person unnecessarily.',
        ],
      },
      {
        heading: 'Unconscious but breathing',
        points: [
          'Place the person in the recovery position on their side and keep the airway clear.',
          'If not breathing normally, start chest compressions at the centre of the chest, 100–120 per minute.',
          'Stay on the line with emergency services and follow the dispatcher’s instructions.',
        ],
      },
    ],
  },
];
