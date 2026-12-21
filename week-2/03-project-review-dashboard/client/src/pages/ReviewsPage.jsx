import React, { useEffect, useState } from 'react';

import { api } from '../api.js';

export default function ReviewsPage({ submissions, selected, setSelected, reload }) {
  const [reviews, setReviews] = useState([]);
  const [edits, setEdits] = useState({});
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  async function load() {
    if (!selected) return setReviews([]);
    try {
      setReviews(await api(`/submissions/${selected}/reviews`));
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [selected]);

  async function approve(review) {
    if (busyId) return;
    setBusyId(review._id);
    setError('');
    try {
      await api(`/reviews/${review._id}/approve`, 'PATCH', {
        finalFeedback: edits[review._id] ?? review.draftFeedback,
      });
      await load();
      await reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <section>
      <h2>Reviews</h2>
      <label>
        Submission
        <select value={selected} onChange={(e) => setSelected(e.target.value)}>
          <option value="">Choose a submission</option>
          {submissions.map((s) => (
            <option key={s._id} value={s._id}>
              {s.projectName}
            </option>
          ))}
        </select>
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      {selected && reviews.length === 0 && <p>No reviews yet. Draft one from the Submissions page.</p>}
      {reviews.map((r) => (
        <article key={r._id}>
          <small>{r.status === 'approved' ? 'Approved' : 'Draft, not released'}</small>
          {r.status === 'draft' ? (
            <>
              <textarea
                rows={12}
                value={edits[r._id] ?? r.draftFeedback}
                onChange={(e) => setEdits({ ...edits, [r._id]: e.target.value })}
              />
              <button disabled={busyId === r._id} onClick={() => approve(r)}>
                Approve and release
              </button>
            </>
          ) : (
            <>
              <h4>Approved feedback</h4>
              <pre>{r.finalFeedback}</pre>
              <details>
                <summary>Original AI draft</summary>
                <pre>{r.draftFeedback}</pre>
              </details>
            </>
          )}
        </article>
      ))}
    </section>
  );
}
