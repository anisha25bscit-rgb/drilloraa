import { Router } from 'express';
import Incident from '../models/Incident.js';
import Team from '../models/Team.js';
import { protect, requireManager } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';
import { INCIDENT_STATUSES, INCIDENT_TYPES, SEVERITIES } from '../utils/constants.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { cleanString, escapeRegex, toNumber } from '../utils/serialize.js';

const router = Router();
const TEAM_FIELDS = 'name type status leader';

async function populatedIncident(id) {
  return Incident.findById(id).populate('assignedTeams', TEAM_FIELDS);
}

router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { status, severity, type, q } = req.query;
    const filter = {};

    if (status && status !== 'All' && INCIDENT_STATUSES.includes(String(status))) {
      filter.status = String(status);
    }
    if (severity && severity !== 'All' && SEVERITIES.includes(String(severity))) {
      filter.severity = String(severity);
    }
    if (type && type !== 'All' && INCIDENT_TYPES.includes(String(type))) {
      filter.type = String(type);
    }
    const search = cleanString(typeof q === 'string' ? q : '');
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: regex }, { location: regex }, { zone: regex }, { description: regex }, { type: regex }];
    }

    const incidents = await Incident.find(filter)
      .sort({ createdAt: -1 })
      .populate('assignedTeams', TEAM_FIELDS);

    res.json({ incidents: incidents.map((incident) => incident.toJSON()) });
  })
);

router.post(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const title = cleanString(req.body.title);
    const type = cleanString(req.body.type, 'Other');
    const severity = cleanString(req.body.severity, 'Moderate');
    const status = cleanString(req.body.status, 'Active');
    const zone = cleanString(req.body.zone);
    const location = cleanString(req.body.location);
    const description = cleanString(req.body.description);
    const affectedPeople = Math.max(0, Math.round(toNumber(req.body.affectedPeople, 0)));

    if (title.length < 4) throw new HttpError(400, 'Please give the incident a clear title (at least 4 characters).');
    if (!INCIDENT_TYPES.includes(type)) throw new HttpError(400, 'Please choose a valid incident type.');
    if (!SEVERITIES.includes(severity)) throw new HttpError(400, 'Please choose a valid severity level.');
    if (!zone) throw new HttpError(400, 'Please choose the zone where this is happening.');
    if (!location) throw new HttpError(400, 'Please add a landmark or street for the location.');
    if (!INCIDENT_STATUSES.includes(status)) throw new HttpError(400, 'Invalid incident status.');
    if (affectedPeople > 5_000_000) throw new HttpError(400, 'Affected people count looks too large.');

    // Community reports always start as Active; only coordinators can set another status.
    const canManage = ['admin', 'responder'].includes(req.user.role);
    const incident = await Incident.create({
      title: title.slice(0, 140),
      type,
      severity,
      status: canManage ? status : 'Active',
      zone: zone.slice(0, 80),
      location: location.slice(0, 180),
      description: description.slice(0, 1200),
      affectedPeople,
      reportedBy: req.user._id,
      reportedByName: req.user.name,
    });

    await logActivity({
      type: 'incident',
      action: 'reported',
      message: `${title} · ${zone}`,
      actorName: req.user.name,
      severity: ['Critical', 'High'].includes(severity) ? 'danger' : 'warning',
    });

    const populated = await populatedIncident(incident._id);
    res.status(201).json({ incident: populated.toJSON() });
  })
);

router.patch(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const incident = await Incident.findById(req.params.id);
    if (!incident) throw new HttpError(404, 'Incident not found.');

    const previousStatus = incident.status;
    const { title, type, severity, status, zone, location, description, affectedPeople } = req.body;

    if (title !== undefined) {
      const nextTitle = cleanString(title);
      if (nextTitle.length < 4) throw new HttpError(400, 'Incident title is too short.');
      incident.title = nextTitle.slice(0, 140);
    }
    if (type !== undefined) {
      if (!INCIDENT_TYPES.includes(type)) throw new HttpError(400, 'Invalid incident type.');
      incident.type = type;
    }
    if (severity !== undefined) {
      if (!SEVERITIES.includes(severity)) throw new HttpError(400, 'Invalid severity level.');
      incident.severity = severity;
    }
    if (status !== undefined) {
      if (!INCIDENT_STATUSES.includes(status)) throw new HttpError(400, 'Invalid incident status.');
      incident.status = status;
    }
    if (zone !== undefined) {
      const nextZone = cleanString(zone);
      if (!nextZone) throw new HttpError(400, 'Zone cannot be empty.');
      incident.zone = nextZone.slice(0, 80);
    }
    if (location !== undefined) {
      const nextLocation = cleanString(location);
      if (!nextLocation) throw new HttpError(400, 'Location cannot be empty.');
      incident.location = nextLocation.slice(0, 180);
    }
    if (description !== undefined) incident.description = cleanString(description).slice(0, 1200);
    if (affectedPeople !== undefined) {
      incident.affectedPeople = Math.max(0, Math.round(toNumber(affectedPeople, incident.affectedPeople)));
    }

    let recalled = 0;
    if (incident.status === 'Resolved' && previousStatus !== 'Resolved') {
      const result = await Team.updateMany(
        { assignedIncident: incident._id },
        { $set: { status: 'Available', assignedIncident: null } }
      );
      recalled = result.modifiedCount || 0;
      incident.assignedTeams = [];
    }

    await incident.save();

    let message = `${incident.title} updated`;
    let severityLog = 'info';
    if (status !== undefined && status !== previousStatus) {
      if (incident.status === 'Resolved') {
        message = `${incident.title} marked as resolved${recalled ? ` · ${recalled} team(s) released` : ''}`;
        severityLog = 'success';
      } else {
        message = `${incident.title} moved to ${incident.status}`;
        severityLog = incident.status === 'Active' ? 'warning' : 'info';
      }
    }

    await logActivity({
      type: 'incident',
      action: status !== undefined && status !== previousStatus ? incident.status.toLowerCase() : 'updated',
      message,
      actorName: req.user.name,
      severity: severityLog,
    });

    const populated = await populatedIncident(incident._id);
    res.json({ incident: populated.toJSON() });
  })
);

router.delete(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const incident = await Incident.findById(req.params.id);
    if (!incident) throw new HttpError(404, 'Incident not found.');

    await Team.updateMany(
      { assignedIncident: incident._id },
      { $set: { status: 'Available', assignedIncident: null } }
    );
    await incident.deleteOne();

    await logActivity({
      type: 'incident',
      action: 'removed',
      message: `${incident.title} removed from the incident board`,
      actorName: req.user.name,
      severity: 'info',
    });

    res.json({ message: 'Incident removed.', id: incident._id.toString() });
  })
);

export default router;
