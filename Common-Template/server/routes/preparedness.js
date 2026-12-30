import { Router } from 'express';
import Drill from '../models/Drill.js';
import { protect, requireManager } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';
import { DRILL_TYPES } from '../utils/constants.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { cleanString, toNumber } from '../utils/serialize.js';

const router = Router();

function serializeDrill(drill, userId) {
  const json = drill.toJSON();
  const attendees = drill.attendees || [];
  delete json.attendees;
  return {
    ...json,
    attendeeCount: (drill.baseAttendees || 0) + attendees.length,
    joined: attendees.some((id) => id.toString() === String(userId)),
  };
}

router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const drills = await Drill.find().sort({ date: 1 });
    res.json({ drills: drills.map((drill) => serializeDrill(drill, req.user._id)) });
  })
);

router.post(
  '/',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const title = cleanString(req.body.title);
    const type = cleanString(req.body.type, 'Evacuation');
    const description = cleanString(req.body.description);
    const zone = cleanString(req.body.zone);
    const host = cleanString(req.body.host, 'Drillora Community Team') || 'Drillora Community Team';
    const durationMins = Math.round(toNumber(req.body.durationMins, 60));
    const capacity = Math.round(toNumber(req.body.capacity, 0));
    const date = new Date(req.body.date);

    if (title.length < 4) throw new HttpError(400, 'Please give the drill a clear title.');
    if (!DRILL_TYPES.includes(type)) throw new HttpError(400, 'Please choose a valid drill type.');
    if (!zone) throw new HttpError(400, 'Please choose a zone for the drill.');
    if (Number.isNaN(date.getTime())) throw new HttpError(400, 'Please pick a valid date and time.');
    if (date.getTime() <= Date.now()) throw new HttpError(400, 'Drill date must be in the future.');
    if (durationMins < 10 || durationMins > 600) throw new HttpError(400, 'Duration must be between 10 and 600 minutes.');
    if (capacity < 1 || capacity > 100000) throw new HttpError(400, 'Capacity must be between 1 and 100,000 seats.');

    const drill = await Drill.create({
      title: title.slice(0, 140),
      type,
      description: description.slice(0, 600),
      zone: zone.slice(0, 80),
      date,
      durationMins,
      host: host.slice(0, 100),
      capacity,
      baseAttendees: 0,
      attendees: [],
    });

    await logActivity({
      type: 'drill',
      action: 'scheduled',
      message: `New preparedness drill scheduled: ${drill.title} · ${drill.zone}`,
      actorName: req.user.name,
      severity: 'success',
    });

    res.status(201).json({ drill: serializeDrill(drill, req.user._id) });
  })
);

router.delete(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const drill = await Drill.findById(req.params.id);
    if (!drill) throw new HttpError(404, 'Drill not found.');
    await drill.deleteOne();

    await logActivity({
      type: 'drill',
      action: 'removed',
      message: `${drill.title} was removed from the drill calendar`,
      actorName: req.user.name,
      severity: 'info',
    });

    res.json({ message: 'Drill removed.', id: drill._id.toString() });
  })
);

router.post(
  '/:id/join',
  protect,
  asyncHandler(async (req, res) => {
    const drill = await Drill.findById(req.params.id);
    if (!drill) throw new HttpError(404, 'Drill not found.');
    if (new Date(drill.date).getTime() <= Date.now()) {
      throw new HttpError(400, 'This drill has already taken place.');
    }

    const index = drill.attendees.findIndex((id) => id.toString() === req.user._id.toString());
    let joined;
    if (index >= 0) {
      drill.attendees.splice(index, 1);
      joined = false;
    } else {
      const count = drill.baseAttendees + drill.attendees.length;
      if (count >= drill.capacity) throw new HttpError(400, 'This drill is full. Please pick another session.');
      drill.attendees.push(req.user._id);
      joined = true;
    }
    await drill.save();

    await logActivity({
      type: 'drill',
      action: joined ? 'registered' : 'cancelled',
      message: joined
        ? `${req.user.name} registered for ${drill.title}`
        : `${req.user.name} released their spot for ${drill.title}`,
      actorName: req.user.name,
      severity: joined ? 'success' : 'info',
    });

    res.json({ drill: serializeDrill(drill, req.user._id), joined });
  })
);

export default router;
