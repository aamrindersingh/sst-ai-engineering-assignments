import { systemPrompt } from './prompt.js';

export class ProviderError extends Error {}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((p) => (typeof p === 'string' ? p : (p?.text ?? ''))).join('');
  return '';
}

export function buildMessages(history, prompt) {
  return [{ role: 'system', content: systemPrompt }, ...history, { role: 'user', content: prompt }];
}

export function createTutorService({ llm, store, onModelInput }) {
  return {
    async chat(conversationId, prompt) {
      const messages = buildMessages(store.get(conversationId), prompt);
      onModelInput?.(conversationId, messages);

      let text;
      try {
        text = textOf((await llm.invoke(messages))?.content).trim();
      } catch {
        throw new ProviderError('The AI provider failed');
      }
      if (!text) throw new ProviderError('The AI provider returned an empty answer');

      store.addTurn(conversationId, prompt, text);
      return text;
    },
    clear(conversationId) {
      store.clear(conversationId);
    },
  };
}
