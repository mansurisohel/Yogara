import mongoose from 'mongoose';

const recommendationSchema = new mongoose.Schema(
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
    reasoning: {
      type: String,
      required: true,
    },
    inputs: {
      mood: Number,
      stress: Number,
      energy: Number,
      focus: Number,
      goal: String,
      time: Number,
      environment: String,
      experience: String,
      difficulty: String,
      intensity: String,
      sessionType: String,
    },
    status: {
      type: String,
      enum: ['presented', 'started', 'completed', 'skipped', 'dismissed'],
      default: 'presented',
    },
    prediction: {
      completionProbability: Number,
      source: {
        type: String,
        enum: ['rule', 'ml'],
        default: 'rule',
      },
    },
    rating: Number,
    timeOfDay: String,
  },
  {
    timestamps: true,
  }
);

recommendationSchema.index({ user: 1, createdAt: -1 });
recommendationSchema.index({ status: 1 });

const Recommendation = mongoose.model('Recommendation', recommendationSchema);
export default Recommendation;
