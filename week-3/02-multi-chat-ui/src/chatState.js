export function makeChat(id) {
  return { id, title: 'New chat', messages: [], pending: false, error: '', draft: '' };
}

export function initialState(id) {
  return { chats: [makeChat(id)], activeId: id };
}

function patch(state, id, change) {
  return { ...state, chats: state.chats.map((c) => (c.id === id ? { ...c, ...change(c) } : c)) };
}

export function titleFrom(prompt) {
  const clean = prompt.trim().replace(/\s+/g, ' ');
  return clean.length > 40 ? clean.slice(0, 40) + '...' : clean;
}

export function canSend(chat, text) {
  return Boolean(chat) && !chat.pending && text.trim().length > 0;
}

export function reducer(state, action) {
  switch (action.type) {
    case 'new': {
      const empty = state.chats.find((c) => c.messages.length === 0 && !c.pending);
      if (empty) return { ...state, activeId: empty.id };
      return { chats: [makeChat(action.id), ...state.chats], activeId: action.id };
    }
    case 'select':
      return state.chats.some((c) => c.id === action.id) ? { ...state, activeId: action.id } : state;
    case 'send': {
      const chat = state.chats.find((c) => c.id === action.id);
      if (!canSend(chat, action.text)) return state;
      const text = action.text.trim();
      return patch(state, action.id, (c) => ({
        title: c.messages.length === 0 ? titleFrom(text) : c.title,
        messages: [...c.messages, { role: 'user', content: text }],
        pending: true,
        error: '',
        draft: '',
      }));
    }
    case 'reply':
      return patch(state, action.id, (c) => ({
        messages: [...c.messages, { role: 'assistant', content: action.text }],
        pending: false,
      }));
    case 'fail':
      return patch(state, action.id, (c) => {
        const last = c.messages[c.messages.length - 1];
        const dropped = last && last.role === 'user';
        return {
          messages: dropped ? c.messages.slice(0, -1) : c.messages,
          draft: dropped ? last.content : '',
          title: c.messages.length === 1 ? 'New chat' : c.title,
          pending: false,
          error: action.message,
        };
      });
    case 'remove': {
      const left = state.chats.filter((c) => c.id !== action.id);
      if (left.length === 0) return initialState(action.fallbackId);
      const activeId = state.activeId === action.id ? left[0].id : state.activeId;
      return { chats: left, activeId };
    }
    default:
      return state;
  }
}
