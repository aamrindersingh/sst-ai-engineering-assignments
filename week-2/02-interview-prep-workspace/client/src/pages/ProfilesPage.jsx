import React, { useState } from 'react';

import { api } from '../api.js';

export default function ProfilesPage({ profiles, reload }) {
  const [role, setRole] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [topics, setTopics] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api('/profiles', 'POST', {
        role,
        experienceLevel: level,
        topics: topics.split(',').map((t) => t.trim()).filter(Boolean),
      });
      setRole('');
      setTopics('');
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
        <h2>New profile</h2>
        <label>
          Role
          <input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="Frontend Developer" />
        </label>
        <label>
          Experience level
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </label>
        <label>
          Topics (comma separated)
          <input required value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="JavaScript, React" />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button disabled={busy}>{busy ? 'Saving...' : 'Save profile'}</button>
      </form>
      <h2>Saved profiles</h2>
      {profiles.length === 0 && <p>No profiles yet.</p>}
      <ul>
        {profiles.map((p) => (
          <li key={p._id}>
            <strong>{p.role}</strong> ({p.experienceLevel}): {p.topics.join(', ')}
          </li>
        ))}
      </ul>
    </section>
  );
}
