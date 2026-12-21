import 'dotenv/config';
import mongoose from 'mongoose';

import { createApp } from './app.js';
import AnswerReview from './models/AnswerReview.js';
import InterviewProfile from './models/InterviewProfile.js';
import PracticeSet from './models/PracticeSet.js';
import { getDefaultAiService } from './services/ai.service.js';

const ai = await getDefaultAiService();
await mongoose.connect(process.env.MONGODB_URI);

const app = createApp({
  Profile: InterviewProfile,
  PracticeSet,
  AnswerReview,
  ai,
  origin: process.env.CLIENT_ORIGIN,
});

const port = process.env.PORT || 8002;
app.listen(port, () => console.log(`interview prep api on http://localhost:${port}`));
