import 'dotenv/config';
import mongoose from 'mongoose';

import { createApp } from './app.js';
import { getModel } from './model.js';
import Conversation from './models/Conversation.js';
import Message from './models/Message.js';
import { createRepo } from './repo.js';
import { createTutorService } from './tutorService.js';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing, copy .env.example to .env');

const llm = await getModel();
await mongoose.connect(process.env.MONGODB_URI);
await Promise.all([Conversation.init(), Message.init()]);

const repo = createRepo({ Conversation, Message });
const tutor = createTutorService({ llm, repo });
const port = process.env.PORT || 8005;

createApp({ tutor, repo, origin: process.env.CLIENT_ORIGIN }).listen(port, () => {
  console.log(`persistent tutor api on http://localhost:${port}`);
});
