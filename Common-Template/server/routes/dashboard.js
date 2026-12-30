import { Router } from 'express';
import Activity from '../models/Activity.js';
import Incident from '../models/Incident.js';
import Resource from '../models/Resource.js';
import ResourceRequest from '../models/ResourceRequest.js';
import Shelter from '../models/Shelter.js';
import Team from '../models/Team.js';
import { getConnectionMode } from '../config/db.js';
import { protect } from '../middleware/auth.js';
import { SEVERITIES } from '../utils/constants.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get(
  '/',
  protect,
  asyncHandler(async (_req, res) => {
    const [incidents, shelters, teams, resources, activities, pendingRequests] = await Promise.all([
      Incident.find().sort({ createdAt: -1 }),
      Shelter.find(),
      Team.find(),
      Resource.find(),
      Activity.find().sort({ createdAt: -1 }).limit(6),
      ResourceRequest.countDocuments({ status: 'Pending' }),
    ]);

    const unresolved = incidents.filter((incident) => incident.status !== 'Resolved');
    const activeIncidents = incidents.filter((incident) => ['Active', 'Monitoring'].includes(incident.status)).length;
    const criticalIncidents = unresolved.filter((incident) => incident.severity === 'Critical').length;

    const openShelters = shelters.filter((shelter) => shelter.status === 'Open');
    const totalCapacity = openShelters.reduce((sum, shelter) => sum + shelter.capacity, 0);
    const occupancy = openShelters.reduce((sum, shelter) => sum + shelter.occupancy, 0);
    const availableBeds = Math.max(0, totalCapacity - occupancy);
    const shelterUsagePct = totalCapacity ? Math.round((occupancy / totalCapacity) * 100) : 0;

    const availableTeams = teams.filter((team) => team.status === 'Available').length;
    const deployedTeams = teams.filter((team) => team.status === 'Deployed').length;
    const totalPersonnel = teams.reduce((sum, team) => sum + team.members, 0);

    const lowStockResources = resources.filter((resource) => resource.quantity <= resource.minThreshold).length;
    const outOfStockResources = resources.filter((resource) => resource.quantity <= 0).length;
    const healthyResources = resources.filter((resource) => resource.quantity > resource.minThreshold).length;
    const resourceHealthPct = resources.length ? Math.round((healthyResources / resources.length) * 100) : 0;

    const shelterReadiness = totalCapacity ? (availableBeds / totalCapacity) * 100 : 0;
    const teamReadiness = teams.length ? (availableTeams / teams.length) * 100 : 0;
    const resilienceScore = Math.round(
      shelterReadiness * 0.3 + teamReadiness * 0.35 + resourceHealthPct * 0.35
    );

    let resilienceLabel = 'At risk';
    if (resilienceScore >= 75) resilienceLabel = 'Strong';
    else if (resilienceScore >= 55) resilienceLabel = 'Moderate';

    const typeCounts = new Map();
    for (const incident of unresolved) {
      typeCounts.set(incident.type, (typeCounts.get(incident.type) || 0) + 1);
    }
    const incidentsByType = Array.from(typeCounts, ([name, value]) => ({ name, value })).sort(
      (a, b) => b.value - a.value
    );

    const incidentsBySeverity = SEVERITIES.map((name) => ({
      name,
      value: unresolved.filter((incident) => incident.severity === name).length,
    }));

    const shelterOccupancy = [...shelters]
      .filter((shelter) => shelter.status === 'Open')
      .sort((a, b) => b.occupancy / b.capacity - a.occupancy / a.capacity)
      .slice(0, 5)
      .map((shelter) => ({
        id: shelter._id.toString(),
        name: shelter.name,
        zone: shelter.zone,
        capacity: shelter.capacity,
        occupancy: shelter.occupancy,
        percent: Math.round((shelter.occupancy / shelter.capacity) * 100),
      }));

    const teamsById = new Map(teams.map((team) => [team._id.toString(), team]));
    const recentIncidents = unresolved.slice(0, 4).map((incident) => {
      const json = incident.toJSON();
      return {
        ...json,
        assignedTeams: incident.assignedTeams
          .map((teamId) => teamsById.get(teamId.toString()))
          .filter(Boolean)
          .map((team) => ({
            id: team._id.toString(),
            name: team.name,
            type: team.type,
            status: team.status,
            leader: team.leader,
          })),
      };
    });

    res.json({
      stats: {
        activeIncidents,
        criticalIncidents,
        totalIncidents: incidents.length,
        resolvedIncidents: incidents.length - unresolved.length,
        openShelters: openShelters.length,
        totalShelters: shelters.length,
        totalCapacity,
        occupancy,
        availableBeds,
        shelterUsagePct,
        availableTeams,
        deployedTeams,
        totalTeams: teams.length,
        totalPersonnel,
        totalResources: resources.length,
        lowStockResources,
        outOfStockResources,
        resourceHealthPct,
        pendingRequests,
      },
      resilienceScore,
      resilienceLabel,
      readiness: {
        shelter: Math.round(shelterReadiness),
        teams: Math.round(teamReadiness),
        supplies: resourceHealthPct,
      },
      incidentsByType,
      incidentsBySeverity,
      shelterOccupancy,
      recentIncidents,
      activity: activities.map((item) => item.toJSON()),
      meta: {
        generatedAt: new Date().toISOString(),
        database: getConnectionMode(),
      },
    });
  })
);

export default router;
