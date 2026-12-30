import path from 'node:path';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../config/db.js';
import Activity from '../models/Activity.js';
import Drill from '../models/Drill.js';
import Incident from '../models/Incident.js';
import Reservation from '../models/Reservation.js';
import Resource from '../models/Resource.js';
import ResourceRequest from '../models/ResourceRequest.js';
import Shelter from '../models/Shelter.js';
import Team from '../models/Team.js';
import User from '../models/User.js';
import { DEFAULT_CHECKLIST } from '../utils/constants.js';

dotenv.config();

const DEMO_PASSWORD = 'Drillora@2026';

const now = new Date();
const hoursAgo = (hours) => new Date(now.getTime() - hours * 60 * 60 * 1000);
const daysFromNow = (days, hour = 10) => {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

function makeChecklist(doneCount = 0) {
  return DEFAULT_CHECKLIST.map((item, index) => ({
    ...item,
    done: index < doneCount,
  }));
}

export async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return { seeded: false };
  }

  if (force) {
    await Promise.all([
      Activity.deleteMany({}),
      Drill.deleteMany({}),
      Incident.deleteMany({}),
      Reservation.deleteMany({}),
      Resource.deleteMany({}),
      ResourceRequest.deleteMany({}),
      Shelter.deleteMany({}),
      Team.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const [admin, responder, volunteer, citizen] = await User.create([
    {
      name: 'Aarav Menon',
      email: 'admin@drillora.app',
      password: DEMO_PASSWORD,
      role: 'admin',
      phone: '+91 98400 11001',
      location: 'Chennai, Tamil Nadu',
      checklist: makeChecklist(6),
    },
    {
      name: 'Meera Nair',
      email: 'responder@drillora.app',
      password: DEMO_PASSWORD,
      role: 'responder',
      phone: '+91 98400 11002',
      location: 'Adyar, Chennai',
      checklist: makeChecklist(5),
    },
    {
      name: 'Priya Raman',
      email: 'volunteer@drillora.app',
      password: DEMO_PASSWORD,
      role: 'volunteer',
      phone: '+91 98400 11003',
      location: 'Velachery, Chennai',
      checklist: makeChecklist(5),
    },
    {
      name: 'Rohan Iyer',
      email: 'citizen@drillora.app',
      password: DEMO_PASSWORD,
      role: 'citizen',
      phone: '+91 98400 11004',
      location: 'T Nagar, Chennai',
      checklist: makeChecklist(3),
    },
  ]);

  const incidents = await Incident.create([
    {
      title: 'Cyclone Bhavani intensifies off Chennai coast',
      type: 'Cyclone',
      severity: 'Critical',
      status: 'Active',
      zone: 'Marina Coast',
      location: 'Bay of Bengal, 40 km east of Marina Beach',
      description:
        'Cyclone Bhavani has intensified into a severe cyclonic storm with wind speeds touching 125 km/h. Landfall is expected within 18 hours. Coastal communities are being moved to shelters and fishing operations are suspended.',
      affectedPeople: 12500,
      reportedBy: admin._id,
      reportedByName: 'IMD Regional Centre',
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(0.4),
    },
    {
      title: 'Adyar River breaches warning level at Kotturpuram',
      type: 'Flood',
      severity: 'Critical',
      status: 'Active',
      zone: 'Kotturpuram',
      location: 'Adyar River bridge, Kotturpuram',
      description:
        'Continuous overnight rainfall has pushed the Adyar River above the 4.2 m warning level. Low-lying streets near the riverbank are inundated and residents are advised to relocate to higher ground immediately.',
      affectedPeople: 3400,
      reportedBy: responder._id,
      reportedByName: 'TN Flood Control Room',
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(1.1),
    },
    {
      title: 'Warehouse fire near Guindy industrial estate',
      type: 'Fire',
      severity: 'High',
      status: 'Active',
      zone: 'Guindy',
      location: 'Plot 14, Guindy Industrial Estate',
      description:
        'A fire broke out in a chemical storage warehouse late last night. Eight fire tenders are on site and the adjoining blocks have been evacuated. Residents within 1 km should keep windows closed.',
      affectedPeople: 120,
      reportedBy: admin._id,
      reportedByName: 'Fire & Rescue Services',
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(0.8),
    },
    {
      title: 'Waterlogging strands residents in Velachery',
      type: 'Flood',
      severity: 'High',
      status: 'Monitoring',
      zone: 'Velachery',
      location: 'Velachery Main Road & TCS Junction',
      description:
        'Knee-deep water is reported at several junctions. Pumping teams are working to clear storm drains. Avoid the Velachery bypass and use the Pallikaranai diversion if travel is essential.',
      affectedPeople: 850,
      reportedBy: responder._id,
      reportedByName: 'Zone 4 Ward Officer',
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(4),
    },
    {
      title: 'Storm uproots trees along OMR tech corridor',
      type: 'Storm',
      severity: 'Moderate',
      status: 'Contained',
      zone: 'OMR',
      location: 'Old Mahabalipuram Road, Perungudi Toll',
      description:
        'High winds brought down four trees and a stretch of overhead cabling. Traffic is moving on a single lane while the electricity board restores power. No injuries have been reported.',
      affectedPeople: 60,
      reportedBy: volunteer._id,
      reportedByName: 'Meera Nair',
      createdAt: hoursAgo(22),
      updatedAt: hoursAgo(10),
    },
    {
      title: 'Heatwave advisory issued for Tambaram',
      type: 'Heatwave',
      severity: 'Moderate',
      status: 'Monitoring',
      zone: 'Tambaram',
      location: 'Tambaram Sanatorium & West Tambaram',
      description:
        'Daytime temperatures are expected to stay 3–4°C above normal for the next 48 hours. Outdoor workers are advised to take shade breaks, drink water regularly and watch for signs of heat exhaustion.',
      affectedPeople: 600,
      reportedBy: admin._id,
      reportedByName: 'District Health Office',
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(12),
    },
    {
      title: 'Minor tremor recorded near Sriperumbudur',
      type: 'Earthquake',
      severity: 'Low',
      status: 'Resolved',
      zone: 'Sriperumbudur',
      location: 'Sriperumbudur Industrial Corridor',
      description:
        'A light 3.1 magnitude tremor was recorded with no damage to life or property. Structural inspections of nearby industrial units have been completed and normal operations resumed.',
      affectedPeople: 0,
      reportedBy: admin._id,
      reportedByName: 'National Center for Seismology',
      createdAt: hoursAgo(52),
      updatedAt: hoursAgo(40),
    },
  ]);

  const shelters = await Shelter.create([
    {
      name: 'St. Thomas Community Hall',
      zone: 'Adyar',
      address: 'No. 12, Lattice Bridge Road, Adyar, Chennai 600020',
      capacity: 320,
      occupancy: 214,
      amenities: ['Drinking Water', 'Medical Aid', 'Hot Meals', 'Charging Station', 'Pet Friendly'],
      contact: '+91 44 2445 1100',
      status: 'Open',
      managedBy: 'Greater Chennai Corporation',
    },
    {
      name: 'Velachery Government Higher Secondary School',
      zone: 'Velachery',
      address: '100 Feet Bypass Road, Velachery, Chennai 600042',
      capacity: 450,
      occupancy: 390,
      amenities: ['Drinking Water', 'Hot Meals', 'Women-Only Wing', 'Medical Aid', 'Wheelchair Access'],
      contact: '+91 44 2243 2200',
      status: 'Open',
      managedBy: 'Greater Chennai Corporation',
    },
    {
      name: 'Marina Community Centre',
      zone: 'Marina Coast',
      address: 'Kamarajar Salai, near Marina Lighthouse, Chennai 600005',
      capacity: 600,
      occupancy: 275,
      amenities: ['Drinking Water', 'Hot Meals', 'Medical Aid', 'Charging Station', 'Child Care'],
      contact: '+91 44 2536 3300',
      status: 'Open',
      managedBy: 'Greater Chennai Corporation',
    },
    {
      name: 'Guindy Indoor Stadium',
      zone: 'Guindy',
      address: 'SIDCO Industrial Estate, Guindy, Chennai 600032',
      capacity: 800,
      occupancy: 146,
      amenities: ['Drinking Water', 'Medical Aid', 'Hot Meals', 'Pet Friendly', 'Wheelchair Access', 'Charging Station'],
      contact: '+91 44 2250 4400',
      status: 'Open',
      managedBy: 'Sports Development Authority',
    },
    {
      name: 'Perungudi Community Library',
      zone: 'Perungudi',
      address: 'Thoraipakkam-Pallavaram Radial Road, Perungudi 600096',
      capacity: 180,
      occupancy: 162,
      amenities: ['Drinking Water', 'Charging Station', 'Medical Aid'],
      contact: '+91 44 2496 5500',
      status: 'Open',
      managedBy: 'Greater Chennai Corporation',
    },
    {
      name: 'Tambaram Corporation Hall',
      zone: 'Tambaram',
      address: 'Mudichur Road, West Tambaram, Chennai 600045',
      capacity: 260,
      occupancy: 74,
      amenities: ['Drinking Water', 'Hot Meals', 'Women-Only Wing', 'Child Care'],
      contact: '+91 44 2226 6600',
      status: 'Open',
      managedBy: 'Tambaram City Municipal Corporation',
    },
    {
      name: 'Kotturpuram Relief Camp',
      zone: 'Kotturpuram',
      address: 'River View Road, Kotturpuram, Chennai 600085',
      capacity: 220,
      occupancy: 0,
      amenities: ['Drinking Water'],
      contact: '+91 44 2441 7700',
      status: 'Closed',
      managedBy: 'Greater Chennai Corporation',
    },
  ]);

  const resources = await Resource.create([
    {
      name: 'Drinking Water',
      category: 'Water',
      quantity: 2400,
      unit: 'litres',
      zone: 'Central Depot, Guindy',
      minThreshold: 800,
      updatedBy: 'Aarav Menon',
    },
    {
      name: 'Emergency Food Kits',
      category: 'Food',
      quantity: 520,
      unit: 'packs',
      zone: 'Central Depot, Guindy',
      minThreshold: 200,
      updatedBy: 'Aarav Menon',
    },
    {
      name: 'First Aid Kits',
      category: 'Medical',
      quantity: 140,
      unit: 'kits',
      zone: 'Health Warehouse, Adyar',
      minThreshold: 60,
      updatedBy: 'Meera Nair',
    },
    {
      name: 'Blankets',
      category: 'Shelter',
      quantity: 900,
      unit: 'units',
      zone: 'Central Depot, Guindy',
      minThreshold: 400,
      updatedBy: 'Aarav Menon',
    },
    {
      name: 'Tarpaulins',
      category: 'Shelter',
      quantity: 118,
      unit: 'rolls',
      zone: 'Relief Hub, Velachery',
      minThreshold: 150,
      updatedBy: 'Meera Nair',
    },
    {
      name: 'ORS & Electrolyte Sachets',
      category: 'Medical',
      quantity: 3000,
      unit: 'sachets',
      zone: 'Health Warehouse, Adyar',
      minThreshold: 1000,
      updatedBy: 'Meera Nair',
    },
    {
      name: 'Portable Generators',
      category: 'Rescue',
      quantity: 12,
      unit: 'units',
      zone: 'Equipment Yard, Guindy',
      minThreshold: 6,
      updatedBy: 'Aarav Menon',
    },
    {
      name: 'Rescue Ropes & Harnesses',
      category: 'Rescue',
      quantity: 34,
      unit: 'sets',
      zone: 'Equipment Yard, Guindy',
      minThreshold: 20,
      updatedBy: 'Aarav Menon',
    },
    {
      name: 'Sanitation & Hygiene Kits',
      category: 'Sanitation',
      quantity: 64,
      unit: 'kits',
      zone: 'Relief Hub, Velachery',
      minThreshold: 80,
      updatedBy: 'Meera Nair',
    },
    {
      name: 'Baby Food & Nutrition Packs',
      category: 'Food',
      quantity: 210,
      unit: 'packs',
      zone: 'Relief Hub, Velachery',
      minThreshold: 100,
      updatedBy: 'Aarav Menon',
    },
  ]);

  const teams = await Team.create([
    {
      name: 'Alpha Rescue Unit',
      type: 'Rescue',
      status: 'Available',
      leader: 'Capt. Arjun Rao',
      members: 14,
      base: 'Guindy',
      contact: '+91 94440 22110',
      skills: ['Swift-water rescue', 'Rope rescue', 'Collapsed structure search'],
    },
    {
      name: 'MedCare Rapid Response',
      type: 'Medical',
      status: 'Deployed',
      leader: 'Dr. Kavya Raman',
      members: 10,
      base: 'Adyar',
      contact: '+91 94440 22111',
      skills: ['Trauma care', 'Mobile triage', 'Emergency medicine'],
      assignedIncident: incidents[0]._id,
    },
    {
      name: 'Agni Fire Response',
      type: 'Fire & Hazard',
      status: 'Deployed',
      leader: 'Station Officer Fareed',
      members: 18,
      base: 'Guindy',
      contact: '+91 94440 22112',
      skills: ['Fire suppression', 'Hazmat containment', 'High-rise rescue'],
      assignedIncident: incidents[2]._id,
    },
    {
      name: 'Bravo Engineering Corps',
      type: 'Engineering',
      status: 'Available',
      leader: 'Er. Nithya Das',
      members: 12,
      base: 'Velachery',
      contact: '+91 94440 22113',
      skills: ['Debris clearing', 'Temporary bridges', 'Power restoration'],
    },
    {
      name: 'Coastal Logistics Crew',
      type: 'Logistics',
      status: 'Standby',
      leader: 'Suresh Kumar',
      members: 22,
      base: 'Marina Coast',
      contact: '+91 94440 22114',
      skills: ['Relief distribution', 'Fleet coordination', 'Warehouse management'],
    },
    {
      name: 'Community Volunteers',
      type: 'Volunteer',
      status: 'Available',
      leader: 'Lakshmi Priya',
      members: 45,
      base: 'Tambaram',
      contact: '+91 94440 22115',
      skills: ['Door-to-door alerts', 'Shelter support', 'Crowd management'],
    },
    {
      name: 'Aqua Swift Boat Team',
      type: 'Rescue',
      status: 'Available',
      leader: 'Lt. Vikram Shetty',
      members: 9,
      base: 'Kotturpuram',
      contact: '+91 94440 22116',
      skills: ['Boat evacuation', 'Flood rescue', 'Night operations'],
    },
  ]);

  await Incident.updateOne({ _id: incidents[0]._id }, { $addToSet: { assignedTeams: teams[1]._id } });
  await Incident.updateOne({ _id: incidents[2]._id }, { $addToSet: { assignedTeams: teams[2]._id } });

  const reservations = await Reservation.create([
    {
      shelter: shelters[0]._id,
      user: citizen._id,
      partySize: 4,
      status: 'Reserved',
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(5),
    },
  ]);

  const requests = await ResourceRequest.create([
    {
      resource: resources[1]._id,
      resourceName: resources[1].name,
      resourceCategory: resources[1].category,
      resourceUnit: resources[1].unit,
      resourceZone: resources[1].zone,
      requestedBy: citizen._id,
      quantity: 4,
      note: 'Family of four stranded near T Nagar — need food for two days.',
      status: 'Pending',
      createdAt: hoursAgo(1.2),
      updatedAt: hoursAgo(1.2),
    },
    {
      resource: resources[3]._id,
      resourceName: resources[3].name,
      resourceCategory: resources[3].category,
      resourceUnit: resources[3].unit,
      resourceZone: resources[3].zone,
      requestedBy: volunteer._id,
      quantity: 20,
      note: 'For the collection point at Velachery bus depot.',
      status: 'Approved',
      reviewedBy: admin._id,
      reviewedByName: 'Aarav Menon',
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(8),
    },
    {
      resource: resources[4]._id,
      resourceName: resources[4].name,
      resourceCategory: resources[4].category,
      resourceUnit: resources[4].unit,
      resourceZone: resources[4].zone,
      requestedBy: citizen._id,
      quantity: 6,
      note: 'Roof repair after storm damage.',
      status: 'Rejected',
      reviewedBy: responder._id,
      reviewedByName: 'Meera Nair',
      createdAt: hoursAgo(27),
      updatedAt: hoursAgo(26),
    },
  ]);

  await Drill.create([
    {
      title: 'Cyclone Shelter Evacuation Drill',
      type: 'Evacuation',
      description:
        'Practise moving families to the nearest cyclone shelter, including support for elderly residents and pets.',
      zone: 'Marina Coast',
      date: daysFromNow(3, 9),
      durationMins: 90,
      host: 'Drillora Coastal Resilience Cell',
      capacity: 120,
      baseAttendees: 64,
      attendees: [volunteer._id],
    },
    {
      title: 'Hands-only CPR & First Aid Basics',
      type: 'First Aid',
      description:
        'Learn compression-only CPR, bleeding control and the recovery position from emergency physicians.',
      zone: 'Adyar',
      date: daysFromNow(6, 16),
      durationMins: 120,
      host: 'MedCare Foundation',
      capacity: 60,
      baseAttendees: 31,
    },
    {
      title: 'Flood Safety & Family Go-Bag Workshop',
      type: 'Flood Response',
      description:
        'Build a household go-bag and map safe evacuation routes before the north-east monsoon peaks.',
      zone: 'Velachery',
      date: daysFromNow(9, 11),
      durationMins: 75,
      host: 'Drillora Community Volunteers',
      capacity: 80,
      baseAttendees: 42,
    },
    {
      title: 'Fire Extinguisher Practical',
      type: 'Fire Safety',
      description: 'Hands-on PASS technique practice and a home fire-safety walkthrough.',
      zone: 'Guindy',
      date: daysFromNow(13, 15),
      durationMins: 60,
      host: 'Agni Fire Response',
      capacity: 50,
      baseAttendees: 28,
    },
    {
      title: 'School Earthquake Drop-Cover-Hold',
      type: 'Evacuation',
      description: 'A guided drill for students and teachers on safe classroom evacuation.',
      zone: 'Tambaram',
      date: daysFromNow(18, 10),
      durationMins: 45,
      host: 'District Education Cell',
      capacity: 200,
      baseAttendees: 88,
    },
  ]);

  await Activity.create([
    {
      type: 'team',
      action: 'dispatched',
      message: 'MedCare Rapid Response deployed to Cyclone Bhavani at Marina Coast',
      actorName: 'Aarav Menon',
      severity: 'danger',
      createdAt: hoursAgo(0.4),
    },
    {
      type: 'resource',
      action: 'requested',
      message: 'Rohan Iyer requested 4 packs of Emergency Food Kits',
      actorName: 'Rohan Iyer',
      severity: 'info',
      createdAt: hoursAgo(1.2),
    },
    {
      type: 'incident',
      action: 'reported',
      message: 'Cyclone Bhavani intensifies off Chennai coast · Marina Coast',
      actorName: 'IMD Regional Centre',
      severity: 'danger',
      createdAt: hoursAgo(3),
    },
    {
      type: 'shelter',
      action: 'reserved',
      message: 'Rohan Iyer reserved 4 beds at St. Thomas Community Hall',
      actorName: 'Rohan Iyer',
      severity: 'success',
      createdAt: hoursAgo(5),
    },
    {
      type: 'incident',
      action: 'reported',
      message: 'Adyar River breaches warning level at Kotturpuram',
      actorName: 'TN Flood Control Room',
      severity: 'danger',
      createdAt: hoursAgo(6),
    },
    {
      type: 'resource',
      action: 'approved',
      message: 'Relief request approved: 20 units of Blankets for Priya Raman',
      actorName: 'Aarav Menon',
      severity: 'success',
      createdAt: hoursAgo(8),
    },
    {
      type: 'incident',
      action: 'contained',
      message: 'Storm uproots trees along OMR tech corridor · now contained',
      actorName: 'Meera Nair',
      severity: 'warning',
      createdAt: hoursAgo(10),
    },
    {
      type: 'incident',
      action: 'resolved',
      message: 'Minor tremor recorded near Sriperumbudur marked resolved',
      actorName: 'Aarav Menon',
      severity: 'success',
      createdAt: hoursAgo(40),
    },
  ]);

  return {
    seeded: true,
    counts: {
      users: 4,
      incidents: incidents.length,
      shelters: shelters.length,
      resources: resources.length,
      teams: teams.length,
      drills: 5,
      reservations: reservations.length,
      requests: requests.length,
    },
  };
}

async function runStandalone() {
  const force = process.argv.includes('--force');
  await connectDB();
  const result = await seedDatabase({ force });
  console.log(result.seeded ? `[seed] Database seeded: ${JSON.stringify(result.counts)}` : '[seed] Database already has data. Use "--force" to reset.');
  console.log(`[seed] Demo login: admin@drillora.app / ${DEMO_PASSWORD}`);
  await disconnectDB();
  await mongoose.connection.close().catch(() => {});
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (invokedDirectly) {
  runStandalone().catch((error) => {
    console.error('[seed] Failed:', error);
    process.exit(1);
  });
}
