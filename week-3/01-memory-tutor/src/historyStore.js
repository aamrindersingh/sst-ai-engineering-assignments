export function createHistoryStore() {
  const conversations = new Map();

  return {
    get(id) {
      return [...(conversations.get(id) ?? [])];
    },
    addTurn(id, userText, assistantText) {
      const messages = conversations.get(id) ?? [];
      messages.push({ role: 'user', content: userText }, { role: 'assistant', content: assistantText });
      conversations.set(id, messages);
    },
    clear(id) {
      return conversations.delete(id);
    },
    size() {
      return conversations.size;
    },
  };
}
