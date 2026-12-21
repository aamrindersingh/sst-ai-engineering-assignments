import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true, maxlength: 100 },
  },
  { timestamps: true },
);

schema.index({ updatedAt: -1 });

export default mongoose.model('Conversation', schema);
