import cors from 'cors';
import express from 'express';

import { ProviderError } from './tutorService.js';
import { validId, validPrompt } from './validate.js';

export function createApp({ tutor, origin = 'http://localhost:5173' }) {
  const app = express();
  app.use(cors({ origin }));
  app.use(express.json({ limit: '20kb' }));

  app.post('/api/tutor/chat', async (req, res, next) => {
    try {
      const { conversationId, prompt } = req.body ?? {};
      if (!validId(conversationId)) {
        return res.status(400).json({ error: 'conversationId must be 1 to 100 letters, digits, hyphens or underscores' });
      }
      if (!validPrompt(prompt)) {
        return res.status(400).json({ error: 'prompt must be a non-empty string of at most 4000 characters' });
      }
      const response = await tutor.chat(conversationId, prompt.trim());
      res.json({ conversationId, response });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/tutor/conversations/:id', (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'invalid conversation id' });
    tutor.clear(req.params.id);
    res.status(204).end();
  });

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ error: 'Body is not valid JSON' });
    if (err instanceof ProviderError) return res.status(502).json({ error: err.message });
    console.error('server error:', err?.name);
    res.status(500).json({ error: 'Server error' });
  });

  return app;
}
