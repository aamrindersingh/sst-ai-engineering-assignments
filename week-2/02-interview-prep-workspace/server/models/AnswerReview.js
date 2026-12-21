import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewProfile', required: true, index: true },
    question: { type: String, required: true, maxlength: 1000 },
    answer: { type: String, required: true, maxlength: 5000 },
    feedback: { type: String, required: true, maxlength: 10000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export default mongoose.model('AnswerReview', schema);
