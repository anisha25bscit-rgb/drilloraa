import { Router } from 'express';
import Reservation from '../models/Reservation.js';
import Shelter from '../models/Shelter.js';
import { protect, requireManager } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { cleanString, cleanStringArray, toNumber } from '../utils/serialize.js';

const router = Router();

function validateStatus(status) {
  if (!['Open', 'Closed'].includes(status)) throw new HttpError(400, 'Shelter status must be Open or Closed.');
}

router.get(
  '/',
  protect,
  asyncHandler(async (_req, res) => {
    const shelters = await Shelter.find().sort({ status: 1, name: 1 });
    res.json({ shelters: shelters.map((shelter) => shelter.toJSON()) });
  })
);

router.post(
  '/',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const name = cleanString(req.body.name);
    const zone = cleanString(req.body.zone);
    const address = cleanString(req.body.address);
    const capacity = Math.round(toNumber(req.body.capacity, 0));
    const occupancy = Math.max(0, Math.round(toNumber(req.body.occupancy, 0)));
    const amenities = cleanStringArray(req.body.amenities);
    const contact = cleanString(req.body.contact);
    const status = cleanString(req.body.status, 'Open') || 'Open';
    const managedBy = cleanString(req.body.managedBy, 'Drillora Relief Cell') || 'Drillora Relief Cell';

    if (name.length < 3) throw new HttpError(400, 'Shelter name must be at least 3 characters long.');
    if (!zone) throw new HttpError(400, 'Please choose a zone for this shelter.');
    if (address.length < 5) throw new HttpError(400, 'Please add a full address for this shelter.');
    if (capacity < 1 || capacity > 100000) throw new HttpError(400, 'Capacity must be between 1 and 100,000 beds.');
    if (occupancy > capacity) throw new HttpError(400, 'Current occupancy cannot exceed total capacity.');
    validateStatus(status);

    const shelter = await Shelter.create({
      name: name.slice(0, 120),
      zone: zone.slice(0, 80),
      address: address.slice(0, 220),
      capacity,
      occupancy,
      amenities: amenities.slice(0, 15).map((item) => item.slice(0, 40)),
      contact: contact.slice(0, 24),
      status,
      managedBy: managedBy.slice(0, 100),
    });

    await logActivity({
      type: 'shelter',
      action: 'created',
      message: `New shelter added: ${shelter.name} in ${shelter.zone} (${shelter.capacity} beds)`,
      actorName: req.user.name,
      severity: 'success',
    });

    res.status(201).json({ shelter: shelter.toJSON() });
  })
);

router.patch(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const shelter = await Shelter.findById(req.params.id);
    if (!shelter) throw new HttpError(404, 'Shelter not found.');

    const { name, zone, address, capacity, occupancy, amenities, contact, status, managedBy } = req.body;

    if (name !== undefined) {
      const value = cleanString(name);
      if (value.length < 3) throw new HttpError(400, 'Shelter name must be at least 3 characters long.');
      shelter.name = value.slice(0, 120);
    }
    if (zone !== undefined) {
      const value = cleanString(zone);
      if (!value) throw new HttpError(400, 'Zone cannot be empty.');
      shelter.zone = value.slice(0, 80);
    }
    if (address !== undefined) {
      const value = cleanString(address);
      if (value.length < 5) throw new HttpError(400, 'Address is too short.');
      shelter.address = value.slice(0, 220);
    }
    if (capacity !== undefined) {
      const value = Math.round(toNumber(capacity, 0));
      if (value < 1 || value > 100000) throw new HttpError(400, 'Capacity must be between 1 and 100,000 beds.');
      shelter.capacity = value;
    }
    if (occupancy !== undefined) {
      const value = Math.round(toNumber(occupancy, -1));
      if (value < 0) throw new HttpError(400, 'Occupancy cannot be negative.');
      shelter.occupancy = value;
    }
    if (shelter.occupancy > shelter.capacity) {
      throw new HttpError(400, 'Occupancy cannot exceed total capacity.');
    }
    if (amenities !== undefined) {
      shelter.amenities = cleanStringArray(amenities).slice(0, 15).map((item) => item.slice(0, 40));
    }
    if (contact !== undefined) shelter.contact = cleanString(contact).slice(0, 24);
    if (status !== undefined) {
      validateStatus(status);
      shelter.status = status;
    }
    if (managedBy !== undefined) shelter.managedBy = cleanString(managedBy, 'Drillora Relief Cell').slice(0, 100);

    await shelter.save();

    await logActivity({
      type: 'shelter',
      action: 'updated',
      message: `${shelter.name} updated · ${shelter.occupancy}/${shelter.capacity} beds in use · ${shelter.status}`,
      actorName: req.user.name,
      severity: 'info',
    });

    res.json({ shelter: shelter.toJSON() });
  })
);

router.delete(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const shelter = await Shelter.findById(req.params.id);
    if (!shelter) throw new HttpError(404, 'Shelter not found.');

    await Reservation.updateMany(
      { shelter: shelter._id, status: 'Reserved' },
      { $set: { status: 'Cancelled' } }
    );
    await shelter.deleteOne();

    await logActivity({
      type: 'shelter',
      action: 'removed',
      message: `${shelter.name} was removed from the shelter directory`,
      actorName: req.user.name,
      severity: 'warning',
    });

    res.json({ message: 'Shelter removed.', id: shelter._id.toString() });
  })
);

router.post(
  '/:id/reserve',
  protect,
  asyncHandler(async (req, res) => {
    const partySize = Math.round(toNumber(req.body.partySize, 0));
    if (partySize < 1 || partySize > 20) throw new HttpError(400, 'You can reserve between 1 and 20 beds at a time.');

    const shelter = await Shelter.findById(req.params.id);
    if (!shelter) throw new HttpError(404, 'Shelter not found.');
    if (shelter.status !== 'Open') throw new HttpError(400, 'This shelter is currently closed for new arrivals.');

    const existing = await Reservation.findOne({ user: req.user._id, status: 'Reserved' }).populate('shelter', 'name');
    if (existing) {
      const existingName = existing.shelter?.name || 'another shelter';
      throw new HttpError(409, `You already have an active reservation at ${existingName}. Cancel it before booking another shelter.`);
    }

    const available = shelter.capacity - shelter.occupancy;
    if (available <= 0) throw new HttpError(400, 'This shelter is full right now. Please choose another shelter.');
    if (partySize > available) {
      throw new HttpError(400, `Only ${available} bed${available === 1 ? '' : 's'} available at this shelter.`);
    }

    const reservation = await Reservation.create({
      shelter: shelter._id,
      user: req.user._id,
      partySize,
      status: 'Reserved',
    });
    shelter.occupancy += partySize;
    await shelter.save();

    await logActivity({
      type: 'shelter',
      action: 'reserved',
      message: `${req.user.name} reserved ${partySize} bed${partySize === 1 ? '' : 's'} at ${shelter.name}`,
      actorName: req.user.name,
      severity: 'success',
    });

    const populated = await Reservation.findById(reservation._id).populate(
      'shelter',
      'name zone address contact capacity occupancy status'
    );
    res.status(201).json({ reservation: populated.toJSON() });
  })
);

export default router;
