import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, maxlength: 100 },
    experienceLevel: { type: String, required: true, enum: ['Beginner', 'Intermediate', 'Advanced'] },
    topics: {
      type: [String],
      validate: {
        validator: (list) => list.length > 0 && list.every((t) => typeof t === 'string' && t.trim().length > 0),
        message: 'topics must be a non-empty array of non-empty strings',
      },
    },
  },
  { timestamps: true },
);

export default mongoose.model('InterviewProfile', schema);
