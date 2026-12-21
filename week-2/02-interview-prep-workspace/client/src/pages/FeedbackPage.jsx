import React, { useEffect, useState } from 'react';

import { api } from '../api.js';
import ProfilePicker from './ProfilePicker.jsx';

export default function FeedbackPage({ profiles, selected, setSelected }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!selected) return setReviews([]);
    try {
      setReviews(await api(`/profiles/${selected}/reviews`));
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [selected]);

  async function submit(e) {
    e.preventDefault();
    if (busy || !selected) return;
    setBusy(true);
    setError('');
    try {
      await api('/practice/review', 'POST', { profileId: selected, question, answer });
      setAnswer('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Answer feedback</h2>
      <ProfilePicker profiles={profiles} selected={selected} setSelected={setSelected} />
      <form onSubmit={submit}>
        <label>
          Question
          <input required value={question} onChange={(e) => setQuestion(e.target.value)} />
        </label>
        <label>
          Your answer
          <textarea required rows={5} value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </label>
        <button disabled={busy || !selected}>{busy ? 'Reviewing...' : 'Get feedback'}</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <h3>History</h3>
      {reviews.length === 0 && <p>No saved feedback for this profile yet.</p>}
      {reviews.map((r) => (
        <article key={r._id}>
          <strong>{r.question}</strong>
          <p>{r.answer}</p>
          <pre>{r.feedback}</pre>
        </article>
      ))}
    </section>
  );
}
