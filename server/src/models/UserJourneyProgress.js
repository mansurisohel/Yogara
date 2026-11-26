import mongoose from 'mongoose';

const userJourneyProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    location: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JourneyLocation',
      required: true,
    },
    status: {
      type: String,
      enum: ['locked', 'unlocked', 'completed'],
      default: 'locked',
    },
    unlockedAt: Date,
    completedAt: Date,
  },
  {
    timestamps: true,
  }
);

userJourneyProgressSchema.index({ user: 1, location: 1 }, { unique: true });

const UserJourneyProgress = mongoose.model('UserJourneyProgress', userJourneyProgressSchema);
export default UserJourneyProgress;
