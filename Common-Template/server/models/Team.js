import mongoose from 'mongoose';
import { jsonOptions } from '../utils/serialize.js';
import { TEAM_STATUSES, TEAM_TYPES } from '../utils/constants.js';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, enum: TEAM_TYPES, default: 'Rescue' },
    status: { type: String, enum: TEAM_STATUSES, default: 'Available' },
    leader: { type: String, required: true, trim: true, maxlength: 80 },
    members: { type: Number, default: 1, min: 1 },
    base: { type: String, default: 'Central Command', trim: true, maxlength: 100 },
    contact: { type: String, default: '', trim: true, maxlength: 24 },
    skills: { type: [String], default: [] },
    assignedIncident: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', default: null },
  },
  { timestamps: true, toJSON: jsonOptions }
);

export default mongoose.model('Team', teamSchema);
