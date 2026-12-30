import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['incident', 'shelter', 'resource', 'team', 'drill', 'auth', 'system'],
      default: 'system',
    },
    action: { type: String, default: 'update', trim: true, maxlength: 60 },
    message: { type: String, required: true, trim: true, maxlength: 240 },
    actorName: { type: String, default: 'Drillora Control', trim: true, maxlength: 80 },
    severity: { type: String, enum: ['info', 'success', 'warning', 'danger'], default: 'info' },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id?.toString?.() ?? ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

activitySchema.index({ createdAt: -1 });

export default mongoose.model('Activity', activitySchema);
