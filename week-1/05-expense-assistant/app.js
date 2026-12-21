import express from 'express';

import { callUpstream, errorHandler, finalAgentText, requireText, sendAnswer } from '../shared/http.js';

export const systemPrompt = [
  'You are a budgeting assistant for one simulated month. All amounts are in INR.',
  'Never do arithmetic yourself and never guess numbers. Use the tools for totals, category amounts, the breakdown and the budget.',
  'Combined questions need several tool calls, for example the highest category and the remaining budget.',
  'For "can I spend another X" pass X as plannedExtraSpend to get_budget_status and report what it returns.',
  'If a category has no recorded expenses, say so plainly.',
  'Budgeting suggestions must point at categories from the breakdown, with their real amounts.',
  'Reply in short plain text.',
].join('\n');

export function createApp({ agent }) {
  const app = express();
  app.use(express.json({ limit: '20kb' }));

  app.post('/expenses/chat', async (req, res) => {
    const prompt = requireText(req.body, 'prompt', 1000);
    const result = await callUpstream(() =>
      agent.invoke({ messages: [{ role: 'user', content: prompt }] }),
    );
    sendAnswer(res, finalAgentText(result));
  });

  app.use(errorHandler);
  return app;
}
