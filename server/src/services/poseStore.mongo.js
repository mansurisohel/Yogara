import YogaPose from '../models/YogaPose.js';
import YogaSession from '../models/YogaSession.js';
import UserSession from '../models/UserSession.js';
import Challenge from '../models/Challenge.js';
import PoseAnalysis from '../models/PoseAnalysis.js';
import AIConversation from '../models/AIConversation.js';

/** MongoDB persistence for poseCleanup.js. */
export const mongoPoseStore = {
  listActivePoses: () => YogaPose.find({ isActive: true }).lean(),

  /** Re-point every reference to a duplicate at the kept pose. Returns how many documents changed per collection. */
  async repoint(dupIds, keeperId) {
    const inDups = { $in: dupIds };
    const n = (r) => r.modifiedCount ?? r.nModified ?? 0;
    return {
      sessionExercises: n(await YogaSession.updateMany({ 'exercises.pose': inDups }, { $set: { 'exercises.$[e].pose': keeperId } }, { arrayFilters: [{ 'e.pose': inDups }] })),
      posesCompleted: n(await UserSession.updateMany({ 'posesCompleted.pose': inDups }, { $set: { 'posesCompleted.$[e].pose': keeperId } }, { arrayFilters: [{ 'e.pose': inDups }] })),
      posesSkipped: n(await UserSession.updateMany({ posesSkipped: inDups }, { $set: { 'posesSkipped.$[e]': keeperId } }, { arrayFilters: [{ e: inDups }] })),
      challenges: n(await Challenge.updateMany({ 'criteria.specificPoses': inDups }, { $set: { 'criteria.specificPoses.$[e]': keeperId } }, { arrayFilters: [{ e: inDups }] })),
      poseAnalyses: n(await PoseAnalysis.updateMany({ pose: inDups }, { $set: { pose: keeperId } })),
      aiConversations: n(await AIConversation.updateMany({ 'context.poseId': inDups }, { $set: { 'context.poseId': keeperId } })),
    };
  },

  hide: (dupIds, keeperId) => YogaPose.updateMany({ _id: { $in: dupIds } }, { $set: { isActive: false, duplicateOf: keeperId } }),
  purge: (dupIds) => YogaPose.deleteMany({ _id: { $in: dupIds } }),
};
