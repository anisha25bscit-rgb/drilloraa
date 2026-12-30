import mongoose from 'mongoose';
import { jsonOptions } from '../utils/serialize.js';
import { RESOURCE_CATEGORIES } from '../utils/constants.js';

const resourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: RESOURCE_CATEGORIES, default: 'Food' },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'units', trim: true, maxlength: 24 },
    zone: { type: String, default: 'Central Depot', trim: true, maxlength: 80 },
    minThreshold: { type: Number, default: 0, min: 0 },
    updatedBy: { type: String, default: 'Control Room', trim: true, maxlength: 80 },
  },
  { timestamps: true, toJSON: jsonOptions }
);

export default mongoose.model('Resource', resourceSchema);
