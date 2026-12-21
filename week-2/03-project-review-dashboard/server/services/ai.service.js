import 'dotenv/config';

import { reviewerSystemPrompt, reviewerUserPrompt } from '../prompts/reviewer.js';

export class AiError extends Error {}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((p) => (typeof p === 'string' ? p : (p?.text ?? ''))).join('');
  return '';
}

export function createAiService(llm) {
  return {
    async draftReview(rubric, submission) {
      let text;
      try {
        const message = await llm.invoke([
          { role: 'system', content: reviewerSystemPrompt(rubric) },
          { role: 'user', content: reviewerUserPrompt(submission) },
        ]);
        text = textOf(message?.content).trim();
      } catch {
        throw new AiError('The AI provider failed');
      }
      if (!text) throw new AiError('The AI provider returned an empty draft');
      return text;
    },
  };
}

let cached;
export async function getDefaultAiService() {
  if (!cached) {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is missing');
    const { ChatGoogle } = await import('@langchain/google');
    cached = createAiService(
      new ChatGoogle({
        model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        apiKey: process.env.GEMINI_API_KEY,
        temperature: 0.2,
        maxOutputTokens: 2500,
      }),
    );
  }
  return cached;
}
