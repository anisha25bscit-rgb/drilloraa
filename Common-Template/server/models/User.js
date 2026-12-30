import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { jsonOptions } from '../utils/serialize.js';
import { ROLES } from '../utils/constants.js';

const checklistItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true, maxlength: 180 },
    category: { type: String, default: 'Emergency Kit', trim: true, maxlength: 60 },
    done: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ROLES, default: 'citizen' },
    phone: { type: String, default: '', trim: true, maxlength: 24 },
    location: { type: String, default: '', trim: true, maxlength: 120 },
    checklist: { type: [checklistItemSchema], default: [] },
  },
  { timestamps: true, toJSON: jsonOptions }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model('User', userSchema);
