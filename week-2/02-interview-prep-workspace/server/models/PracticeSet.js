import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewProfile', required: true, index: true },
    questionsText: { type: String, required: true, maxlength: 20000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export default mongoose.model('PracticeSet', schema);
