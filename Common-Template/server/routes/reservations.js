import { Router } from 'express';
import Reservation from '../models/Reservation.js';
import Shelter from '../models/Shelter.js';
import { isManager, protect } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';
import { asyncHandler, HttpError } from '../utils/http.js';

const router = Router();

router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const reservation = await Reservation.findOne({ user: req.user._id, status: 'Reserved' })
      .sort({ createdAt: -1 })
      .populate('shelter', 'name zone address contact capacity occupancy status');
    res.json({ reservation: reservation ? reservation.toJSON() : null });
  })
);

router.delete(
  '/:id',
  protect,
  asyncHandler(async (req, res) => {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) throw new HttpError(404, 'Reservation not found.');
    if (reservation.user.toString() !== req.user._id.toString() && !isManager(req.user)) {
      throw new HttpError(403, 'You can only cancel your own reservation.');
    }
    if (reservation.status !== 'Reserved') throw new HttpError(400, 'This reservation is no longer active.');

    const shelter = await Shelter.findById(reservation.shelter);
    reservation.status = 'Cancelled';
    await reservation.save();

    if (shelter) {
      shelter.occupancy = Math.max(0, shelter.occupancy - reservation.partySize);
      await shelter.save();
    }

    await logActivity({
      type: 'shelter',
      action: 'cancelled',
      message: `${req.user.name} cancelled a ${reservation.partySize}-bed reservation${shelter ? ` at ${shelter.name}` : ''}`,
      actorName: req.user.name,
      severity: 'info',
    });

    res.json({ message: 'Reservation cancelled and beds released.', id: reservation._id.toString() });
  })
);

export default router;
