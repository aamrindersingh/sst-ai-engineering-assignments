import React, { useState } from 'react';

import { api } from '../api.js';

function parseCriteria(textValue) {
  return textValue
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(':');
      return at === -1
        ? { name: line, description: line }
        : { name: line.slice(0, at).trim(), description: line.slice(at + 1).trim() };
    });
}

export default function RubricsPage({ rubrics, reload }) {
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [criteria, setCriteria] = useState('functionality: core features work\nvalidation: inputs are checked\nerror handling: clear status codes\ncode organization: sensible structure');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api('/rubrics', 'POST', {
        title,
        assignmentInstructions: instructions,
        criteria: parseCriteria(criteria),
      });
      setTitle('');
      setInstructions('');
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <form onSubmit={submit}>
        <h2>New rubric</h2>
        <label>
          Title
          <input required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Assignment instructions
          <textarea required rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        </label>
        <label>
          Criteria, one per line as name: description
          <textarea required rows={5} value={criteria} onChange={(e) => setCriteria(e.target.value)} />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button disabled={busy}>{busy ? 'Saving...' : 'Save rubric'}</button>
      </form>
      <h2>Saved rubrics</h2>
      {rubrics.length === 0 && <p>No rubrics yet.</p>}
      {rubrics.map((r) => (
        <article key={r._id}>
          <strong>{r.title}</strong>
          <ul>
            {r.criteria.map((c) => (
              <li key={c.name}>
                {c.name}: {c.description}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}
