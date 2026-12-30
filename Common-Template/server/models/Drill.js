import mongoose from 'mongoose';
import { jsonOptions } from '../utils/serialize.js';
import { DRILL_TYPES } from '../utils/constants.js';

const drillSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    type: { type: String, enum: DRILL_TYPES, default: 'Evacuation' },
    description: { type: String, default: '', trim: true, maxlength: 600 },
    zone: { type: String, required: true, trim: true, maxlength: 80 },
    date: { type: Date, required: true },
    durationMins: { type: Number, default: 60, min: 10, max: 600 },
    host: { type: String, default: 'Drillora Community Team', trim: true, maxlength: 100 },
    capacity: { type: Number, default: 50, min: 1 },
    baseAttendees: { type: Number, default: 0, min: 0 },
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true, toJSON: jsonOptions }
);

export default mongoose.model('Drill', drillSchema);
