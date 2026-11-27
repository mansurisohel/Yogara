import mongoose from 'mongoose';

const poseResultSchema = new mongoose.Schema({
  pose: { type: mongoose.Schema.Types.ObjectId, ref: 'YogaPose' },
  accuracy: { type: Number, default: 0 },
  feedback: [String],
  completed: { type: Boolean, default: false },
  duration: { type: Number, default: 0 }, // actual seconds spent
}, { _id: false });

const moodDataSchema = new mongoose.Schema({
  mood: { type: Number, min: 1, max: 10 },
  stress: { type: Number, min: 1, max: 10 },
  energy: { type: Number, min: 1, max: 10 },
  focus: { type: Number, min: 1, max: 10 },
}, { _id: false });

const userSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'YogaSession',
      required: true,
    },
    status: {
      type: String,
      enum: ['started', 'completed', 'abandoned'],
      default: 'started',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    actualDuration: {
      type: Number, // seconds
      default: 0,
    },
    posesCompleted: [poseResultSchema],
    posesSkipped: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'YogaPose',
    }],
    moodBefore: moodDataSchema,
    moodAfter: moodDataSchema,
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    journalNote: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    xpEarned: {
      type: Number,
      default: 0,
    },
    usedCamera: {
      type: Boolean,
      default: false,
    },
    averageAccuracy: {
      type: Number,
      default: 0,
    },
    // false = finished too early to earn XP / count toward level unlocks.
    // Left undefined on sessions saved before this rule, which count as qualifying.
    counted: { type: Boolean },
  },
  {
    timestamps: true,
  }
);

userSessionSchema.index({ user: 1, createdAt: -1 });
userSessionSchema.index({ user: 1, status: 1 });

const UserSession = mongoose.model('UserSession', userSessionSchema);
export default UserSession;
