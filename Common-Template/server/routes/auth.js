import { Router } from 'express';
import User from '../models/User.js';
import { DEFAULT_CHECKLIST } from '../utils/constants.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { cleanString } from '../utils/serialize.js';
import { protect, signToken } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';

const router = Router();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const name = cleanString(req.body.name);
    const email = cleanString(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const role = cleanString(req.body.role, 'citizen');
    const phone = cleanString(req.body.phone);
    const location = cleanString(req.body.location);

    if (name.length < 2) throw new HttpError(400, 'Please enter your full name.');
    if (!EMAIL_PATTERN.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
    if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters long.');
    if (!['citizen', 'volunteer'].includes(role)) {
      throw new HttpError(400, 'Please choose either Community Member or Volunteer.');
    }
    if (phone && phone.length > 24) throw new HttpError(400, 'Please enter a valid phone number.');

    const existing = await User.findOne({ email });
    if (existing) throw new HttpError(409, 'An account with this email already exists. Try signing in instead.');

    const user = await User.create({
      name,
      email,
      password,
      role,
      phone,
      location,
      checklist: DEFAULT_CHECKLIST.map((item) => ({ ...item })),
    });

    await logActivity({
      type: 'auth',
      action: 'registered',
      message: `${user.name} joined Drillora as a ${role === 'volunteer' ? 'volunteer' : 'community member'}`,
      actorName: user.name,
      severity: 'success',
    });

    res.status(201).json({ token: signToken(user), user: user.toJSON() });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const email = cleanString(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password) throw new HttpError(400, 'Please enter your email and password.');

    const user = await User.findOne({ email }).select('+password');
    if (!user) throw new HttpError(401, 'Invalid email or password.');

    const matches = await user.comparePassword(password);
    if (!matches) throw new HttpError(401, 'Invalid email or password.');

    res.json({ token: signToken(user), user: user.toJSON() });
  })
);

router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toJSON() });
  })
);

router.patch(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const { name, phone, location } = req.body;
    if (name !== undefined) {
      const nextName = cleanString(name);
      if (nextName.length < 2) throw new HttpError(400, 'Please enter your full name.');
      req.user.name = nextName;
    }
    if (phone !== undefined) req.user.phone = cleanString(phone).slice(0, 24);
    if (location !== undefined) req.user.location = cleanString(location).slice(0, 120);
    await req.user.save();
    res.json({ user: req.user.toJSON() });
  })
);

router.post(
  '/me/checklist',
  protect,
  asyncHandler(async (req, res) => {
    const label = cleanString(req.body.label);
    const category = cleanString(req.body.category, 'Personal') || 'Personal';
    if (label.length < 3) throw new HttpError(400, 'Checklist item must be at least 3 characters long.');
    if (req.user.checklist.length >= 30) throw new HttpError(400, 'Your checklist already has 30 items.');

    req.user.checklist.push({
      id: `chk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      label: label.slice(0, 180),
      category: category.slice(0, 60),
      done: false,
    });
    await req.user.save();
    res.status(201).json({ user: req.user.toJSON() });
  })
);

router.patch(
  '/me/checklist/:itemId',
  protect,
  asyncHandler(async (req, res) => {
    const item = req.user.checklist.find((entry) => entry.id === req.params.itemId);
    if (!item) throw new HttpError(404, 'Checklist item not found.');
    item.done = typeof req.body.done === 'boolean' ? req.body.done : !item.done;
    await req.user.save();
    res.json({ user: req.user.toJSON() });
  })
);

router.delete(
  '/me/checklist/:itemId',
  protect,
  asyncHandler(async (req, res) => {
    const index = req.user.checklist.findIndex((entry) => entry.id === req.params.itemId);
    if (index === -1) throw new HttpError(404, 'Checklist item not found.');
    req.user.checklist.splice(index, 1);
    await req.user.save();
    res.json({ user: req.user.toJSON() });
  })
);

export default router;
