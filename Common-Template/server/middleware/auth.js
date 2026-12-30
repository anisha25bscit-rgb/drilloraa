import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { MANAGER_ROLES } from '../utils/constants.js';
import { HttpError } from '../utils/http.js';

function getSecret() {
  return process.env.JWT_SECRET || 'drillora-development-secret-please-change';
}

export function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, getSecret(), { expiresIn: '7d' });
}

export function isManager(user) {
  return Boolean(user && MANAGER_ROLES.includes(user.role));
}

export async function protect(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      throw new HttpError(401, 'Please sign in to continue.');
    }
    const token = header.slice(7).trim();
    if (!token) throw new HttpError(401, 'Please sign in to continue.');

    let decoded;
    try {
      decoded = jwt.verify(token, getSecret());
    } catch {
      throw new HttpError(401, 'Your session has expired. Please sign in again.');
    }

    const user = await User.findById(decoded.id);
    if (!user) throw new HttpError(401, 'Your account could not be found. Please sign in again.');
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireManager(req, _res, next) {
  if (!isManager(req.user)) {
    return next(new HttpError(403, 'This action needs a coordinator or admin account.'));
  }
  return next();
}
