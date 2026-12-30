import mongoose from 'mongoose';
import { jsonOptions } from '../utils/serialize.js';

const reservationSchema = new mongoose.Schema(
  {
    shelter: { type: mongoose.Schema.Types.ObjectId, ref: 'Shelter', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    partySize: { type: Number, required: true, min: 1, max: 20 },
    status: { type: String, enum: ['Reserved', 'Cancelled'], default: 'Reserved' },
  },
  { timestamps: true, toJSON: jsonOptions }
);

reservationSchema.index({ user: 1, status: 1 });

export default mongoose.model('Reservation', reservationSchema);
