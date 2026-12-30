import { Router } from 'express';
import Incident from '../models/Incident.js';
import Team from '../models/Team.js';
import { protect, requireManager } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';
import { TEAM_STATUSES, TEAM_TYPES } from '../utils/constants.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { cleanString, cleanStringArray, toNumber } from '../utils/serialize.js';

const router = Router();
const INCIDENT_FIELDS = 'title severity status zone type';

async function populatedTeam(id) {
  return Team.findById(id).populate('assignedIncident', INCIDENT_FIELDS);
}

router.get(
  '/',
  protect,
  asyncHandler(async (_req, res) => {
    const teams = await Team.find().sort({ status: 1, name: 1 }).populate('assignedIncident', INCIDENT_FIELDS);
    res.json({ teams: teams.map((team) => team.toJSON()) });
  })
);

router.post(
  '/',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const name = cleanString(req.body.name);
    const type = cleanString(req.body.type, 'Rescue');
    const leader = cleanString(req.body.leader);
    const members = Math.round(toNumber(req.body.members, 0));
    const base = cleanString(req.body.base, 'Central Command') || 'Central Command';
    const contact = cleanString(req.body.contact);
    const skills = cleanStringArray(req.body.skills);
    const status = cleanString(req.body.status, 'Available') || 'Available';

    if (name.length < 3) throw new HttpError(400, 'Team name must be at least 3 characters long.');
    if (!TEAM_TYPES.includes(type)) throw new HttpError(400, 'Please choose a valid team type.');
    if (leader.length < 2) throw new HttpError(400, 'Please enter the team leader’s name.');
    if (members < 1 || members > 5000) throw new HttpError(400, 'Team size must be between 1 and 5,000 members.');
    if (!TEAM_STATUSES.includes(status)) throw new HttpError(400, 'Invalid team status.');
    if (status === 'Deployed') throw new HttpError(400, 'New teams start as Available, Standby or Off Duty. Dispatch them from the team card.');

    const team = await Team.create({
      name: name.slice(0, 100),
      type,
      status,
      leader: leader.slice(0, 80),
      members,
      base: base.slice(0, 100),
      contact: contact.slice(0, 24),
      skills: skills.slice(0, 10).map((skill) => skill.slice(0, 40)),
    });

    await logActivity({
      type: 'team',
      action: 'created',
      message: `New ${type} team on boarded: ${team.name} led by ${team.leader}`,
      actorName: req.user.name,
      severity: 'success',
    });

    res.status(201).json({ team: team.toJSON() });
  })
);

router.patch(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const team = await Team.findById(req.params.id);
    if (!team) throw new HttpError(404, 'Team not found.');

    const { name, type, status, leader, members, base, contact, skills } = req.body;

    if (name !== undefined) {
      const value = cleanString(name);
      if (value.length < 3) throw new HttpError(400, 'Team name is too short.');
      team.name = value.slice(0, 100);
    }
    if (type !== undefined) {
      if (!TEAM_TYPES.includes(type)) throw new HttpError(400, 'Invalid team type.');
      team.type = type;
    }
    if (leader !== undefined) {
      const value = cleanString(leader);
      if (value.length < 2) throw new HttpError(400, 'Team leader name is too short.');
      team.leader = value.slice(0, 80);
    }
    if (members !== undefined) {
      const value = Math.round(toNumber(members, 0));
      if (value < 1 || value > 5000) throw new HttpError(400, 'Team size must be between 1 and 5,000 members.');
      team.members = value;
    }
    if (base !== undefined) team.base = (cleanString(base) || 'Central Command').slice(0, 100);
    if (contact !== undefined) team.contact = cleanString(contact).slice(0, 24);
    if (skills !== undefined) team.skills = cleanStringArray(skills).slice(0, 10).map((skill) => skill.slice(0, 40));
    if (status !== undefined) {
      if (!TEAM_STATUSES.includes(status)) throw new HttpError(400, 'Invalid team status.');
      if (status === 'Deployed') throw new HttpError(400, 'Use Dispatch to deploy a team to an incident.');
      if (team.assignedIncident) {
        await Incident.updateOne({ _id: team.assignedIncident }, { $pull: { assignedTeams: team._id } });
        team.assignedIncident = null;
      }
      team.status = status;
    }

    await team.save();
    await logActivity({
      type: 'team',
      action: 'updated',
      message: `${team.name} updated · ${team.status}`,
      actorName: req.user.name,
      severity: 'info',
    });

    const populated = await populatedTeam(team._id);
    res.json({ team: populated.toJSON() });
  })
);

router.delete(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const team = await Team.findById(req.params.id);
    if (!team) throw new HttpError(404, 'Team not found.');

    if (team.assignedIncident) {
      await Incident.updateOne({ _id: team.assignedIncident }, { $pull: { assignedTeams: team._id } });
    }
    await team.deleteOne();

    await logActivity({
      type: 'team',
      action: 'removed',
      message: `${team.name} was removed from the response roster`,
      actorName: req.user.name,
      severity: 'warning',
    });

    res.json({ message: 'Team removed.', id: team._id.toString() });
  })
);

router.post(
  '/:id/dispatch',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const incidentId = cleanString(req.body.incidentId);
    if (!incidentId) throw new HttpError(400, 'Choose an incident to dispatch this team to.');

    const team = await Team.findById(req.params.id);
    if (!team) throw new HttpError(404, 'Team not found.');
    if (team.status === 'Deployed') throw new HttpError(400, 'This team is already deployed. Recall it before dispatching again.');
    if (team.status === 'Off Duty') throw new HttpError(400, 'This team is off duty. Set it to Available or Standby first.');

    const incident = await Incident.findById(incidentId);
    if (!incident) throw new HttpError(404, 'Incident not found.');
    if (incident.status === 'Resolved') throw new HttpError(400, 'Resolved incidents cannot receive new teams.');

    team.status = 'Deployed';
    team.assignedIncident = incident._id;
    await team.save();
    await Incident.updateOne({ _id: incident._id }, { $addToSet: { assignedTeams: team._id } });

    await logActivity({
      type: 'team',
      action: 'dispatched',
      message: `${team.name} dispatched to ${incident.title}`,
      actorName: req.user.name,
      severity: ['Critical', 'High'].includes(incident.severity) ? 'danger' : 'warning',
    });

    const populated = await populatedTeam(team._id);
    res.json({ team: populated.toJSON(), incidentId: incident._id.toString() });
  })
);

router.post(
  '/:id/recall',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const team = await Team.findById(req.params.id);
    if (!team) throw new HttpError(404, 'Team not found.');
    if (!team.assignedIncident && team.status !== 'Deployed') {
      throw new HttpError(400, 'This team is not currently deployed.');
    }

    if (team.assignedIncident) {
      await Incident.updateOne({ _id: team.assignedIncident }, { $pull: { assignedTeams: team._id } });
    }
    team.assignedIncident = null;
    team.status = 'Available';
    await team.save();

    await logActivity({
      type: 'team',
      action: 'recalled',
      message: `${team.name} recalled and marked Available`,
      actorName: req.user.name,
      severity: 'info',
    });

    const populated = await populatedTeam(team._id);
    res.json({ team: populated.toJSON() });
  })
);

export default router;
