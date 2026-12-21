import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true, index: true },
    draftFeedback: { type: String, required: true, maxlength: 12000 },
    finalFeedback: { type: String, maxlength: 12000 },
    status: { type: String, enum: ['draft', 'approved'], default: 'draft' },
  },
  { timestamps: true },
);

export default mongoose.model('Review', schema);
