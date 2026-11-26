import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { YOGA_EXPERIENCE, YOGA_GOALS, ENVIRONMENTS, PRACTICE_TIMES, USER_ROLES } from '../config/constants.js';

/**
 * One entry per signed-in device/browser. Only a SHA-256 hash of the refresh
 * token is stored, so a database leak does not hand out usable sessions.
 */
const refreshSessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    // Set when this token has been exchanged for a new one. It stays valid for
    // a short grace window so two tabs refreshing at the same moment don't
    // knock each other out.
    rotatedAt: { type: Date },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'user',
    },
    profileImage: {
      type: String,
      default: '',
    },
    ageRange: {
      type: String,
      enum: ['18-24', '25-34', '35-44', '45-54', '55-64', '65+', ''],
      default: '',
    },
    experience: {
      type: String,
      enum: [...YOGA_EXPERIENCE, ''],
      default: '',
    },
    goals: [{
      type: String,
      enum: YOGA_GOALS,
    }],
    preferredTime: {
      type: String,
      enum: [...PRACTICE_TIMES, ''],
      default: 'flexible',
    },
    preferredDuration: {
      type: Number,
      default: 15, // minutes
    },
    environment: {
      type: String,
      enum: [...ENVIRONMENTS, ''],
      default: 'home',
    },
    preferences: {
      intensity: {
        type: String,
        enum: ['gentle', 'moderate', 'intense', ''],
        default: 'moderate',
      },
      sessionType: {
        type: String,
        enum: ['breathing', 'mobility', 'strength', 'flexibility', 'meditation', 'mixed', 'relaxation', ''],
        default: 'mixed',
      },
      darkMode: {
        type: Boolean,
        default: false,
      },
      streakReminders: {
        type: Boolean,
        default: true,
      },
    },
    assessmentCompleted: {
      type: Boolean,
      default: false,
    },
    onboardingData: {
      completedAt: Date,
      responses: mongoose.Schema.Types.Mixed,
    },
    gamification: {
      xp: { type: Number, default: 0 },
      level: { type: Number, default: 1 },
      streak: { type: Number, default: 0 },
      longestStreak: { type: Number, default: 0 },
      lastPracticeDate: Date,
      totalSessions: { type: Number, default: 0 },
      totalMinutes: { type: Number, default: 0 },
      badges: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Badge' }],
    },
    refreshTokens: {
      type: [refreshSessionSchema],
      select: false,
      default: [],
    },
    // Highest practice level (1-3) this account may use. Server-controlled: no API accepts it
    // from a client. Deliberately has NO default so accounts created before levels existed
    // (value undefined) can be told apart from new ones (explicitly set to 1 at sign-up).
    progression: {
      unlockedLevel: { type: Number, min: 1, max: 3 },
    },
    // "Restart journey": stage progress counts only XP and sessions earned AFTER this point.
    journeyBaseline: {
      xp: { type: Number, default: 0 },
      sessions: { type: Number, default: 0 },
      resetAt: Date,
    },
    // Last known IANA timezone (e.g. Asia/Kolkata); lets the server reason about the user's local "today".
    timezone: { type: String, default: '' },
    passwordChangedAt: Date,
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
userSchema.index({ 'gamification.xp': -1 });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

// Remove sensitive fields from JSON output
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.refreshTokens;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpire;
  return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
