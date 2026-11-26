import mongoose from 'mongoose';

const moodLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mood: { type: Number, required: true, min: 1, max: 10 },
    stress: { type: Number, required: true, min: 1, max: 10 },
    energy: { type: Number, required: true, min: 1, max: 10 },
    focus: { type: Number, required: true, min: 1, max: 10 },
    context: {
      type: String,
      enum: ['pre_session', 'post_session', 'standalone', 'check_in'],
      default: 'standalone',
    },
    relatedSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UserSession',
    },
    note: {
      type: String,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

moodLogSchema.index({ user: 1, createdAt: -1 });

const MoodLog = mongoose.model('MoodLog', moodLogSchema);
export default MoodLog;
