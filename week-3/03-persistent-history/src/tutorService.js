import { systemPrompt } from './prompt.js';

export class ProviderError extends Error {}

export function buildMessages(history, prompt) {
  return [{ role: 'system', content: systemPrompt }, ...history, { role: 'user', content: prompt }];
}

export function createTutorService({ llm, repo }) {
  return {
    async chat(id, prompt) {
      const history = await repo.history(id);
      let text;
      try {
        const result = await llm.invoke(buildMessages(history, prompt));
        text = typeof result.content === 'string' ? result.content.trim() : '';
      } catch {
        throw new ProviderError('The tutor model could not answer, try again');
      }
      if (!text) throw new ProviderError('The tutor model returned an empty answer');
      await repo.saveTurn(id, prompt, text);
      return text;
    },
  };
}
