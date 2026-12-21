import React, { useEffect, useState } from 'react';

import { api } from '../api.js';
import ProfilePicker from './ProfilePicker.jsx';

export default function PracticePage({ profiles, selected, setSelected }) {
  const [count, setCount] = useState(5);
  const [sets, setSets] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!selected) return setSets([]);
    try {
      setSets(await api(`/profiles/${selected}/practice`));
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [selected]);

  async function generate() {
    if (busy || !selected) return;
    setBusy(true);
    setError('');
    try {
      await api('/practice/generate', 'POST', { profileId: selected, questionCount: Number(count) });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Practice questions</h2>
      <ProfilePicker profiles={profiles} selected={selected} setSelected={setSelected} />
      <label>
        How many questions (1 to 10)
        <input type="number" min="1" max="10" value={count} onChange={(e) => setCount(e.target.value)} />
      </label>
      <button disabled={busy || !selected} onClick={generate}>
        {busy ? 'Generating...' : 'Generate questions'}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
      {sets.map((s) => (
        <article key={s._id}>
          <small>{new Date(s.createdAt).toLocaleString()}</small>
          <pre>{s.questionsText}</pre>
        </article>
      ))}
    </section>
  );
}
