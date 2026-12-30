import mongoose from 'mongoose';
import { jsonOptions } from '../utils/serialize.js';

export const REQUEST_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

const resourceRequestSchema = new mongoose.Schema(
  {
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
    resourceName: { type: String, default: '', trim: true, maxlength: 120 },
    resourceCategory: { type: String, default: '', trim: true, maxlength: 40 },
    resourceUnit: { type: String, default: '', trim: true, maxlength: 24 },
    resourceZone: { type: String, default: '', trim: true, maxlength: 80 },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quantity: { type: Number, required: true, min: 1 },
    note: { type: String, default: '', trim: true, maxlength: 400 },
    status: { type: String, enum: REQUEST_STATUSES, default: 'Pending' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedByName: { type: String, default: '' },
  },
  { timestamps: true, toJSON: jsonOptions }
);

resourceRequestSchema.index({ createdAt: -1 });

export default mongoose.model('ResourceRequest', resourceRequestSchema);
