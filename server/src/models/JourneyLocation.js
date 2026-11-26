import mongoose from 'mongoose';

const journeyLocationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: true,
    },
    region: {
      type: String,
      required: true,
    },
    order: {
      type: Number,
      required: true,
    },
    // Which version of the shipped destination content this row matches (see seed/catalog.js).
    contentVersion: { type: Number },
    imageUrl: {
      type: String,
      default: '',
    },
    unlockCriteria: {
      xpRequired: { type: Number, default: 0 },
      sessionsRequired: { type: Number, default: 0 },
      previousLocation: { type: mongoose.Schema.Types.ObjectId, ref: 'JourneyLocation' },
    },
    practices: [{
      title: String,
      description: String,
      session: { type: mongoose.Schema.Types.ObjectId, ref: 'YogaSession' },
    }],
    educationalContent: [{
      title: String,
      content: String,
      type: { type: String, enum: ['history', 'philosophy', 'technique', 'culture'] },
    }],
    breathingExercises: [{
      name: String,
      description: String,
      duration: Number,
      instructions: [String],
    }],
    meditations: [{
      name: String,
      description: String,
      duration: Number,
      instructions: [String],
    }],
    culturalInfo: {
      type: String,
      default: '',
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

journeyLocationSchema.pre('save', function (next) {
  if (this.isModified('name')) {
    this.slug = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  next();
});

// insertMany (used by the seed script) does NOT run 'save' middleware,
// so slugs must be generated here too or every doc ends up with slug: null.
journeyLocationSchema.pre('insertMany', function (next, docs) {
  if (Array.isArray(docs)) {
    docs.forEach((doc) => {
      if (doc.name && !doc.slug) {
        doc.slug = doc.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      }
    });
  }
  next();
});

journeyLocationSchema.index({ order: 1 });

const JourneyLocation = mongoose.model('JourneyLocation', journeyLocationSchema);
export default JourneyLocation;
