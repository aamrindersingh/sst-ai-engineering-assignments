import express from 'express';

import { callUpstream, errorHandler, finalAgentText, requireText, sendAnswer } from '../shared/http.js';

export const systemPrompt = [
  'You are a university helpdesk assistant.',
  'Answer policy questions only with facts returned by the get_university_information tool.',
  'Call the tool once for every topic the student asks about, for example fees and examination are two calls.',
  'Do the simple reasoning yourself, for example compare the student attendance with the stated minimum, but never invent a rule, date or amount.',
  'If the tool says nothing is stored, say the information is not available and suggest contacting the administration office.',
  'Eligibility is not a guarantee: say "eligible to apply" when that is what the policy says.',
  'Reply in short plain text.',
].join('\n');

export function createApp({ agent }) {
  const app = express();
  app.use(express.json({ limit: '20kb' }));

  app.post('/helpdesk/chat', async (req, res) => {
    const prompt = requireText(req.body, 'prompt', 1000);
    const result = await callUpstream(() =>
      agent.invoke({ messages: [{ role: 'user', content: prompt }] }),
    );
    sendAnswer(res, finalAgentText(result));
  });

  app.use(errorHandler);
  return app;
}
