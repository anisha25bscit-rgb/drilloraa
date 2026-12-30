import mongoose from 'mongoose';
import { jsonOptions } from '../utils/serialize.js';

const shelterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    zone: { type: String, required: true, trim: true, maxlength: 80 },
    address: { type: String, required: true, trim: true, maxlength: 220 },
    capacity: { type: Number, required: true, min: 1 },
    occupancy: { type: Number, default: 0, min: 0 },
    amenities: { type: [String], default: [] },
    contact: { type: String, default: '', trim: true, maxlength: 24 },
    status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
    managedBy: { type: String, default: 'District Authority', trim: true, maxlength: 100 },
  },
  { timestamps: true, toJSON: jsonOptions }
);

export default mongoose.model('Shelter', shelterSchema);
