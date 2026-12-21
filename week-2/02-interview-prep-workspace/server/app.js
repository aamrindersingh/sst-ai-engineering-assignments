import cors from 'cors';
import express from 'express';

import { AiError } from './services/ai.service.js';

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function text(body, field, max) {
  const value = body?.[field];
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, `${field} is required`);
  if (value.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`);
  return value.trim();
}

function objectId(value, name) {
  if (typeof value !== 'string' || !OBJECT_ID.test(value)) throw new HttpError(400, `${name} must be a valid id`);
  return value;
}

export function createApp({ Profile, PracticeSet, AnswerReview, ai, origin = 'http://localhost:5173' }) {
  const app = express();
  app.use(cors({ origin }));
  app.use(express.json({ limit: '50kb' }));

  async function loadProfile(id) {
    const profile = await Profile.findById(objectId(id, 'profileId'));
    if (!profile) throw new HttpError(404, 'Profile not found');
    return profile;
  }

  app.post('/api/profiles', async (req, res) => {
    const role = text(req.body, 'role', 100);
    const experienceLevel = req.body?.experienceLevel;
    if (!LEVELS.includes(experienceLevel)) throw new HttpError(400, `experienceLevel must be one of ${LEVELS.join(', ')}`);
    const topics = req.body?.topics;
    if (!Array.isArray(topics) || topics.length === 0 || topics.length > 15 || topics.some((t) => typeof t !== 'string' || !t.trim() || t.length > 60)) {
      throw new HttpError(400, 'topics must be a non-empty array of up to 15 short strings');
    }
    const profile = await Profile.create({ role, experienceLevel, topics: topics.map((t) => t.trim()) });
    res.status(201).json(profile);
  });

  app.get('/api/profiles', async (req, res) => {
    res.json(await Profile.find().sort({ createdAt: -1 }).lean());
  });

  app.post('/api/practice/generate', async (req, res) => {
    const profileId = objectId(req.body?.profileId, 'profileId');
    const count = req.body?.questionCount;
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      throw new HttpError(400, 'questionCount must be a whole number from 1 to 10');
    }
    const profile = await loadProfile(profileId);
    const questionsText = await ai.generateQuestions(profile, count);
    res.status(201).json(await PracticeSet.create({ profileId: profile._id, questionsText }));
  });

  app.get('/api/profiles/:id/practice', async (req, res) => {
    const profile = await loadProfile(req.params.id);
    res.json(await PracticeSet.find({ profileId: profile._id }).sort({ createdAt: -1, _id: -1 }).lean());
  });

  app.post('/api/practice/review', async (req, res) => {
    const profileId = objectId(req.body?.profileId, 'profileId');
    const question = text(req.body, 'question', 1000);
    const answer = text(req.body, 'answer', 5000);
    const profile = await loadProfile(profileId);
    const feedback = await ai.evaluateAnswer(profile, question, answer);
    res.status(201).json(await AnswerReview.create({ profileId: profile._id, question, answer, feedback }));
  });

  app.get('/api/profiles/:id/reviews', async (req, res) => {
    const profile = await loadProfile(req.params.id);
    res.json(await AnswerReview.find({ profileId: profile._id }).sort({ createdAt: -1, _id: -1 }).lean());
  });

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ error: 'Body is not valid JSON' });
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err instanceof AiError) return res.status(502).json({ error: err.message });
    if (err?.name === 'ValidationError' || err?.name === 'CastError') return res.status(400).json({ error: err.message });
    console.error('server error:', err?.name);
    res.status(500).json({ error: 'Server error' });
  });

  return app;
}
