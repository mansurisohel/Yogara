import mongoose from 'mongoose';

const badgeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    description: {
      type: String,
      required: true,
    },
    icon: {
      type: String,
      default: 'award',
    },
    category: {
      type: String,
      enum: ['consistency', 'achievement', 'journey', 'challenge', 'special'],
      default: 'achievement',
    },
    criteria: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

const Badge = mongoose.model('Badge', badgeSchema);
export default Badge;
