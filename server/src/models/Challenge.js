import mongoose from 'mongoose';

const challengeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      required: true,
    },
    criteria: {
      sessionsRequired: { type: Number, default: 0 },
      durationRequired: { type: Number, default: 0 }, // total minutes
      specificPoses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'YogaPose' }],
      streak: { type: Number, default: 0 },
    },
    xpReward: {
      type: Number,
      default: 100,
    },
    badgeReward: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Badge',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    startDate: Date,
    endDate: Date,
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Challenge = mongoose.model('Challenge', challengeSchema);
export default Challenge;
