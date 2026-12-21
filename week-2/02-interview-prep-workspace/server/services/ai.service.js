import 'dotenv/config';

import { evaluatorPrompt, evaluatorSystemPrompt } from '../prompts/evaluator.js';
import { interviewerPrompt, interviewerSystemPrompt } from '../prompts/interviewer.js';

export class AiError extends Error {}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((p) => (typeof p === 'string' ? p : (p?.text ?? ''))).join('');
  return '';
}

export function createAiService(llm) {
  async function run(system, user) {
    let text;
    try {
      const message = await llm.invoke([
        { role: 'system', content: system },
        { role: 'user', content: user },
      ]);
      text = textOf(message?.content).trim();
    } catch {
      throw new AiError('The AI provider failed');
    }
    if (!text) throw new AiError('The AI provider returned an empty answer');
    return text;
  }

  return {
    generateQuestions: (profile, count) => run(interviewerSystemPrompt, interviewerPrompt(profile, count)),
    evaluateAnswer: (profile, question, answer) =>
      run(evaluatorSystemPrompt, evaluatorPrompt(profile, question, answer)),
  };
}

let cached;
export async function getDefaultAiService() {
  if (!cached) {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is missing');
    const { ChatGoogle } = await import('@langchain/google');
    const llm = new ChatGoogle({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      apiKey: process.env.GEMINI_API_KEY,
      temperature: 0.4,
      maxOutputTokens: 1500,
    });
    cached = createAiService(llm);
  }
  return cached;
}
