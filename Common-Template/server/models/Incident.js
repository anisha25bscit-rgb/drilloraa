import mongoose from 'mongoose';
import { jsonOptions } from '../utils/serialize.js';
import { INCIDENT_STATUSES, INCIDENT_TYPES, SEVERITIES } from '../utils/constants.js';

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    type: { type: String, enum: INCIDENT_TYPES, default: 'Other' },
    severity: { type: String, enum: SEVERITIES, default: 'Moderate' },
    status: { type: String, enum: INCIDENT_STATUSES, default: 'Active' },
    zone: { type: String, required: true, trim: true, maxlength: 80 },
    location: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '', trim: true, maxlength: 1200 },
    affectedPeople: { type: Number, default: 0, min: 0 },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reportedByName: { type: String, default: 'Control Room', trim: true, maxlength: 80 },
    assignedTeams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
  },
  { timestamps: true, toJSON: jsonOptions }
);

incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ status: 1, severity: 1 });

export default mongoose.model('Incident', incidentSchema);
