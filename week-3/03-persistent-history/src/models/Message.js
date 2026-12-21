import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true },
    role: { type: String, required: true, enum: ['user', 'assistant'] },
    content: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

schema.index({ conversationId: 1, createdAt: 1, _id: 1 });

export default mongoose.model('Message', schema);
