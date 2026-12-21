import 'dotenv/config';
import mongoose from 'mongoose';

import { createApp } from './app.js';
import Review from './models/Review.js';
import Rubric from './models/Rubric.js';
import Submission from './models/Submission.js';
import { getDefaultAiService } from './services/ai.service.js';

const ai = await getDefaultAiService();
await mongoose.connect(process.env.MONGODB_URI);

const port = process.env.PORT || 8003;
createApp({ Rubric, Submission, Review, ai, origin: process.env.CLIENT_ORIGIN }).listen(port, () =>
  console.log(`project review api on http://localhost:${port}`),
);
