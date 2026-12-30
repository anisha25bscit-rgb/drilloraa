import { Router } from 'express';
import Activity from '../models/Activity.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 50);
    const activities = await Activity.find().sort({ createdAt: -1 }).limit(limit);
    res.json({ activities: activities.map((item) => item.toJSON()) });
  })
);

export default router;
