import { Router } from 'express';
import Resource from '../models/Resource.js';
import ResourceRequest from '../models/ResourceRequest.js';
import User from '../models/User.js';
import { isManager, protect, requireManager } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';
import { RESOURCE_CATEGORIES } from '../utils/constants.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { cleanString, toNumber } from '../utils/serialize.js';

const populateRequest = [
  { path: 'resource', select: 'name category unit zone quantity minThreshold' },
  { path: 'requestedBy', select: 'name email role' },
];

function serializeRequest(request) {
  const json = request.toJSON();
  if (!json.resource) {
    json.resource = {
      id: '',
      name: json.resourceName || 'Removed stock item',
      category: RESOURCE_CATEGORIES.includes(json.resourceCategory) ? json.resourceCategory : 'Food',
      unit: json.resourceUnit || 'units',
      zone: json.resourceZone || 'Removed from inventory',
      quantity: 0,
      minThreshold: 0,
    };
  }
  return json;
}

export const resourcesRouter = Router();

resourcesRouter.get(
  '/',
  protect,
  asyncHandler(async (_req, res) => {
    const resources = await Resource.find().sort({ category: 1, name: 1 });
    res.json({ resources: resources.map((resource) => resource.toJSON()) });
  })
);

resourcesRouter.post(
  '/',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const name = cleanString(req.body.name);
    const category = cleanString(req.body.category, 'Food');
    const quantity = Math.round(toNumber(req.body.quantity, -1));
    const unit = cleanString(req.body.unit, 'units') || 'units';
    const zone = cleanString(req.body.zone, 'Central Depot') || 'Central Depot';
    const minThreshold = Math.max(0, Math.round(toNumber(req.body.minThreshold, 0)));

    if (name.length < 2) throw new HttpError(400, 'Please enter a resource name.');
    if (!RESOURCE_CATEGORIES.includes(category)) throw new HttpError(400, 'Please choose a valid category.');
    if (quantity < 0) throw new HttpError(400, 'Quantity cannot be negative.');

    const resource = await Resource.create({
      name: name.slice(0, 120),
      category,
      quantity,
      unit: unit.slice(0, 24),
      zone: zone.slice(0, 80),
      minThreshold,
      updatedBy: req.user.name,
    });

    await logActivity({
      type: 'resource',
      action: 'created',
      message: `New relief stock added: ${resource.name} (${resource.quantity} ${resource.unit}) at ${resource.zone}`,
      actorName: req.user.name,
      severity: 'success',
    });

    res.status(201).json({ resource: resource.toJSON() });
  })
);

resourcesRouter.patch(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const resource = await Resource.findById(req.params.id);
    if (!resource) throw new HttpError(404, 'Resource not found.');

    const { name, category, quantity, unit, zone, minThreshold } = req.body;
    if (name !== undefined) {
      const value = cleanString(name);
      if (value.length < 2) throw new HttpError(400, 'Resource name is too short.');
      resource.name = value.slice(0, 120);
    }
    if (category !== undefined) {
      if (!RESOURCE_CATEGORIES.includes(category)) throw new HttpError(400, 'Invalid resource category.');
      resource.category = category;
    }
    if (quantity !== undefined) {
      const value = Math.round(toNumber(quantity, -1));
      if (value < 0) throw new HttpError(400, 'Quantity cannot be negative.');
      resource.quantity = value;
    }
    if (unit !== undefined) resource.unit = (cleanString(unit) || 'units').slice(0, 24);
    if (zone !== undefined) resource.zone = (cleanString(zone) || 'Central Depot').slice(0, 80);
    if (minThreshold !== undefined) {
      const value = Math.round(toNumber(minThreshold, -1));
      if (value < 0) throw new HttpError(400, 'Minimum threshold cannot be negative.');
      resource.minThreshold = value;
    }
    resource.updatedBy = req.user.name;
    await resource.save();

    await logActivity({
      type: 'resource',
      action: 'updated',
      message: `${resource.name} stock updated to ${resource.quantity} ${resource.unit} at ${resource.zone}`,
      actorName: req.user.name,
      severity: resource.quantity <= resource.minThreshold ? 'warning' : 'info',
    });

    res.json({ resource: resource.toJSON() });
  })
);

resourcesRouter.delete(
  '/:id',
  protect,
  requireManager,
  asyncHandler(async (req, res) => {
    const resource = await Resource.findById(req.params.id);
    if (!resource) throw new HttpError(404, 'Resource not found.');

    await ResourceRequest.updateMany(
      { resource: resource._id },
      {
        $set: {
          resourceName: resource.name,
          resourceCategory: resource.category,
          resourceUnit: resource.unit,
          resourceZone: resource.zone,
        },
      }
    );
    await ResourceRequest.updateMany(
      { resource: resource._id, status: 'Pending' },
      { $set: { status: 'Rejected', reviewedByName: 'Stock item removed' } }
    );
    await resource.deleteOne();

    await logActivity({
      type: 'resource',
      action: 'removed',
      message: `${resource.name} was removed from the relief inventory`,
      actorName: req.user.name,
      severity: 'warning',
    });

    res.json({ message: 'Resource removed.', id: resource._id.toString() });
  })
);

resourcesRouter.post(
  '/:id/requests',
  protect,
  asyncHandler(async (req, res) => {
    const quantity = Math.round(toNumber(req.body.quantity, 0));
    const note = cleanString(req.body.note);
    if (quantity < 1) throw new HttpError(400, 'Request at least one unit.');

    const resource = await Resource.findById(req.params.id);
    if (!resource) throw new HttpError(404, 'Resource not found.');
    if (quantity > resource.quantity) {
      throw new HttpError(400, `Only ${resource.quantity} ${resource.unit} of ${resource.name} are available in stock.`);
    }

    const request = await ResourceRequest.create({
      resource: resource._id,
      resourceName: resource.name,
      resourceCategory: resource.category,
      resourceUnit: resource.unit,
      resourceZone: resource.zone,
      requestedBy: req.user._id,
      quantity,
      note: note.slice(0, 400),
      status: 'Pending',
    });

    await logActivity({
      type: 'resource',
      action: 'requested',
      message: `${req.user.name} requested ${quantity} ${resource.unit} of ${resource.name}`,
      actorName: req.user.name,
      severity: 'info',
    });

    const populated = await ResourceRequest.findById(request._id).populate(populateRequest);
    res.status(201).json({ request: serializeRequest(populated) });
  })
);

export const requestsRouter = Router();

requestsRouter.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const filter = isManager(req.user) ? {} : { requestedBy: req.user._id };
    const requests = await ResourceRequest.find(filter)
      .sort({ createdAt: -1 })
      .populate(populateRequest);
    res.json({ requests: requests.map(serializeRequest) });
  })
);

requestsRouter.patch(
  '/:id',
  protect,
  asyncHandler(async (req, res) => {
    const nextStatus = cleanString(req.body.status);
    if (!['Approved', 'Rejected', 'Cancelled'].includes(nextStatus)) {
      throw new HttpError(400, 'Request status must be Approved, Rejected or Cancelled.');
    }

    const request = await ResourceRequest.findById(req.params.id);
    if (!request) throw new HttpError(404, 'Request not found.');
    if (request.status !== 'Pending') {
      throw new HttpError(400, `This request has already been ${request.status.toLowerCase()}.`);
    }

    const resource = await Resource.findById(request.resource);
    if (!resource) throw new HttpError(404, 'The linked resource no longer exists.');
    const requester = await User.findById(request.requestedBy).select('name');

    if (nextStatus === 'Cancelled') {
      if (request.requestedBy.toString() !== req.user._id.toString()) {
        throw new HttpError(403, 'Only the requester can cancel this request.');
      }
      request.status = 'Cancelled';
      await request.save();
      await logActivity({
        type: 'resource',
        action: 'cancelled',
        message: `${req.user.name} cancelled a request for ${request.quantity} ${resource.unit} of ${resource.name}`,
        actorName: req.user.name,
        severity: 'info',
      });
    } else {
      if (!isManager(req.user)) {
        throw new HttpError(403, 'Only a coordinator or admin can approve or reject relief requests.');
      }
      if (nextStatus === 'Approved') {
        if (request.quantity > resource.quantity) {
          throw new HttpError(
            400,
            `Only ${resource.quantity} ${resource.unit} of ${resource.name} remain in stock. Update the stock before approving.`
          );
        }
        resource.quantity -= request.quantity;
        resource.updatedBy = req.user.name;
        await resource.save();
      }
      request.status = nextStatus;
      request.reviewedBy = req.user._id;
      request.reviewedByName = req.user.name;
      await request.save();

      await logActivity({
        type: 'resource',
        action: nextStatus === 'Approved' ? 'approved' : 'rejected',
        message:
          nextStatus === 'Approved'
            ? `Relief request approved: ${request.quantity} ${resource.unit} of ${resource.name} for ${requester?.name || 'a community member'}`
            : `Relief request declined: ${request.quantity} ${resource.unit} of ${resource.name} for ${requester?.name || 'a community member'}`,
        actorName: req.user.name,
        severity: nextStatus === 'Approved' ? 'success' : 'warning',
      });
    }

    const populated = await ResourceRequest.findById(request._id).populate(populateRequest);
    res.json({ request: serializeRequest(populated) });
  })
);
