import mongoose from 'mongoose';

const poseAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UserSession',
    },
    pose: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'YogaPose',
      required: true,
    },
    landmarks: {
      type: mongoose.Schema.Types.Mixed,
      default: [],
    },
    angles: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    accuracy: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    feedback: [{
      type: String,
    }],
    capturedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

poseAnalysisSchema.index({ user: 1, pose: 1 });
poseAnalysisSchema.index({ userSession: 1 });

const PoseAnalysis = mongoose.model('PoseAnalysis', poseAnalysisSchema);
export default PoseAnalysis;
