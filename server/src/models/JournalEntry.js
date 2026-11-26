import mongoose from 'mongoose';

const journalEntrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    relatedSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UserSession',
    },
    content: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    mood: {
      type: Number,
      min: 1,
      max: 10,
    },
    tags: [{
      type: String,
      trim: true,
    }],
  },
  {
    timestamps: true,
  }
);

journalEntrySchema.index({ user: 1, createdAt: -1 });

const JournalEntry = mongoose.model('JournalEntry', journalEntrySchema);
export default JournalEntry;
