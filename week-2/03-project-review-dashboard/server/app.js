import cors from 'cors';
import express from 'express';

import { AiError } from './services/ai.service.js';

const OBJECT_ID = /^[a-f0-9]{24}$/i;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function text(value, name, max, { optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return '';
    throw new HttpError(400, `${name} is required`);
  }
  if (typeof value !== 'string' || (!optional && value.trim() === '')) throw new HttpError(400, `${name} must be text`);
  if (value.length > max) throw new HttpError(400, `${name} must be at most ${max} characters`);
  return value.trim();
}

function id(value, name) {
  if (typeof value !== 'string' || !OBJECT_ID.test(value)) throw new HttpError(400, `${name} must be a valid id`);
  return value;
}

export function createApp({ Rubric, Submission, Review, ai, origin = 'http://localhost:5173' }) {
  const app = express();
  app.use(cors({ origin }));
  app.use(express.json({ limit: '60kb' }));

  app.post('/api/rubrics', async (req, res) => {
    const title = text(req.body?.title, 'title', 120);
    const assignmentInstructions = text(req.body?.assignmentInstructions, 'assignmentInstructions', 4000);
    const input = req.body?.criteria;
    if (!Array.isArray(input) || input.length === 0 || input.length > 12) {
      throw new HttpError(400, 'criteria must be a non-empty array of up to 12 items');
    }
    const criteria = input.map((c, i) => ({
      name: text(c?.name, `criteria[${i}].name`, 80),
      description: text(c?.description, `criteria[${i}].description`, 500),
    }));
    res.status(201).json(await Rubric.create({ title, criteria, assignmentInstructions }));
  });

  app.get('/api/rubrics', async (req, res) => {
    res.json(await Rubric.find().sort({ createdAt: -1 }).lean());
  });

  app.post('/api/submissions', async (req, res) => {
    const rubricId = id(req.body?.rubricId, 'rubricId');
    const projectName = text(req.body?.projectName, 'projectName', 120);
    const summary = text(req.body?.summary, 'summary', 4000);
    const codeExcerpt = text(req.body?.codeExcerpt, 'codeExcerpt', 8000, { optional: true });
    if (!(await Rubric.findById(rubricId))) throw new HttpError(404, 'Rubric not found');
    res.status(201).json(await Submission.create({ rubricId, projectName, summary, codeExcerpt, status: 'pending' }));
  });

  app.get('/api/submissions', async (req, res) => {
    res.json(await Submission.find().sort({ createdAt: -1 }).lean());
  });

  async function loadSubmission(raw) {
    const submission = await Submission.findById(id(raw, 'submission id'));
    if (!submission) throw new HttpError(404, 'Submission not found');
    return submission;
  }

  app.post('/api/submissions/:id/reviews', async (req, res) => {
    const submission = await loadSubmission(req.params.id);
    const rubric = await Rubric.findById(String(submission.rubricId));
    if (!rubric) throw new HttpError(404, 'Rubric not found');
    const draftFeedback = await ai.draftReview(rubric, submission);
    res.status(201).json(await Review.create({ submissionId: submission._id, draftFeedback, status: 'draft' }));
  });

  app.get('/api/submissions/:id/reviews', async (req, res) => {
    const submission = await loadSubmission(req.params.id);
    res.json(await Review.find({ submissionId: submission._id }).sort({ createdAt: -1, _id: -1 }).lean());
  });

  app.patch('/api/reviews/:id/approve', async (req, res) => {
    const reviewId = id(req.params.id, 'review id');
    const finalFeedback = text(req.body?.finalFeedback, 'finalFeedback', 12000);
    const approved = await Review.findOneAndUpdate(
      { _id: reviewId, status: 'draft' },
      { finalFeedback, status: 'approved' },
      { new: true },
    );
    if (!approved) {
      const existing = await Review.findById(reviewId);
      if (!existing) throw new HttpError(404, 'Review not found');
      throw new HttpError(409, 'This review is already approved');
    }
    await Submission.findOneAndUpdate({ _id: String(approved.submissionId) }, { status: 'reviewed' });
    res.json(approved);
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
