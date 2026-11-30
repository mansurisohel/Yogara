import mongoose from 'mongoose';
import { SESSION_TYPES, POSE_DIFFICULTIES, ENVIRONMENTS, YOGA_GOALS } from '../config/constants.js';

const sessionExerciseSchema = new mongoose.Schema({
  pose: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'YogaPose',
    required: true,
  },
  duration: {
    type: Number, // seconds
    required: true,
  },
  order: {
    type: Number,
    required: true,
  },
  instructions: {
    type: String,
    default: '',
  },
  transition: {
    type: String,
    default: '',
  },
  // Section of the practice this exercise belongs to.
  phase: {
    type: String,
    enum: ['warmup', 'main', 'rest', 'cooldown'],
    default: 'main',
  },
  // 'both' = one entry covering right then left (the time is split evenly);
  // 'right' / 'left' are only found on sessions saved before that change.
  side: {
    type: String,
    enum: ['right', 'left', 'both', ''],
    default: '',
  },
  round: { type: Number, default: 1 },
}, { _id: false });

const yogaSessionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    type: {
      type: String,
      required: true,
      enum: SESSION_TYPES,
    },
    difficulty: {
      type: String,
      required: true,
      enum: POSE_DIFFICULTIES,
    },
    estimatedDuration: {
      type: Number, // minutes
      required: true,
    },
    environments: [{
      type: String,
      enum: ENVIRONMENTS,
    }],
    goals: [{
      type: String,
      enum: YOGA_GOALS,
    }],
    exercises: [sessionExerciseSchema],
    isGenerated: {
      type: Boolean,
      default: false,
    },
    generatedFor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reasoning: {
      type: String,
      default: '',
    },
    isTemplate: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

yogaSessionSchema.index({ type: 1, difficulty: 1 });
yogaSessionSchema.index({ generatedFor: 1, createdAt: -1 });

const YogaSession = mongoose.model('YogaSession', yogaSessionSchema);
export default YogaSession;
