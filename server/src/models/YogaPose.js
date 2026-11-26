import mongoose from 'mongoose';
import { POSE_DIFFICULTIES, POSE_CATEGORIES, TARGET_AREAS } from '../config/constants.js';

const yogaPoseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    sanskritName: {
      type: String,
      trim: true,
      default: '',
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    difficulty: {
      type: String,
      required: true,
      enum: POSE_DIFFICULTIES,
    },
    description: {
      type: String,
      required: true,
    },
    instructions: [{
      type: String,
    }],
    breathingGuidance: {
      type: String,
      default: '',
    },
    defaultDuration: {
      type: Number, // seconds
      default: 30,
    },
    categories: [{
      type: String,
      enum: POSE_CATEGORIES,
    }],
    targetAreas: [{
      type: String,
      enum: TARGET_AREAS,
    }],
    commonMistakes: [{
      type: String,
    }],
    benefits: [{
      type: String,
    }],
    contraindications: [{
      type: String,
    }],
    imageUrl: {
      type: String,
      default: '',
    },
    videoUrl: {
      type: String,
      default: '',
    },
    // Pose detection reference angles (for CV)
    poseRules: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    // Practised on both sides (left/right). Deliberately NO default: documents
    // created before this field existed stay `undefined` and the planner falls back to a heuristic.
    bilateral: { type: Boolean },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Set when this entry was merged into another because it described the same pose.
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'YogaPose' },
  },
  {
    timestamps: true,
  }
);

// Auto-generate slug from name
yogaPoseSchema.pre('save', function (next) {
  if (this.isModified('name')) {
    this.slug = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  next();
});

// insertMany (used by the seed script) does NOT run 'save' middleware,
// so slugs must be generated here too or every doc ends up with slug: null.
yogaPoseSchema.pre('insertMany', function (next, docs) {
  if (Array.isArray(docs)) {
    docs.forEach((doc) => {
      if (doc.name && !doc.slug) {
        doc.slug = doc.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      }
    });
  }
  next();
});

yogaPoseSchema.index({ difficulty: 1 });
yogaPoseSchema.index({ categories: 1 });
yogaPoseSchema.index({ targetAreas: 1 });

const YogaPose = mongoose.model('YogaPose', yogaPoseSchema);
export default YogaPose;
