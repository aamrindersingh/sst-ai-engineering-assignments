import { useEffect, useReducer, useRef, useState } from 'react';
import { deleteConversation, sendPrompt } from './api.js';
import { canSend, initialState, reducer } from './chatState.js';

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () => initialState(crypto.randomUUID()));
  const [text, setText] = useState('');
  const bottom = useRef(null);
  const active = state.chats.find((c) => c.id === state.activeId);

  useEffect(() => {
    setText(active.draft || '');
  }, [state.activeId, active.draft]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [active.messages.length, active.pending]);

  async function submit(e) {
    e.preventDefault();
    if (!canSend(active, text)) return;
    const id = active.id;
    const prompt = text.trim();
    dispatch({ type: 'send', id, text: prompt });
    setText('');
    try {
      const reply = await sendPrompt(id, prompt);
      dispatch({ type: 'reply', id, text: reply });
    } catch (err) {
      dispatch({ type: 'fail', id, message: err.message });
    }
  }

  function remove(id) {
    deleteConversation(id);
    dispatch({ type: 'remove', id, fallbackId: crypto.randomUUID() });
  }

  return (
    <div className="app">
      <aside>
        <button className="new" onClick={() => dispatch({ type: 'new', id: crypto.randomUUID() })}>
          new chat
        </button>
        <ul>
          {state.chats.map((c) => (
            <li key={c.id} className={c.id === state.activeId ? 'on' : ''}>
              <button className="pick" onClick={() => dispatch({ type: 'select', id: c.id })}>
                {c.title}
                {c.pending && <span className="dot"> ...</span>}
              </button>
              <button className="del" aria-label="delete chat" onClick={() => remove(c.id)}>
                x
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <main>
        <div className="log">
          {active.messages.length === 0 && <p className="hint">ask the tutor anything</p>}
          {active.messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>
              {m.content}
            </div>
          ))}
          {active.pending && <div className="msg assistant wait">thinking...</div>}
          {active.error && <div className="error">{active.error}</div>}
          <div ref={bottom} />
        </div>
        <form onSubmit={submit}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="type a question"
            disabled={active.pending}
          />
          <button disabled={!canSend(active, text)}>send</button>
        </form>
      </main>
    </div>
  );
}
