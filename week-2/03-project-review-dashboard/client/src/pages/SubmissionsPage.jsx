import React, { useState } from 'react';

import { api } from '../api.js';

export default function SubmissionsPage({ rubrics, submissions, reload, openReviews }) {
  const [rubricId, setRubricId] = useState('');
  const [projectName, setProjectName] = useState('');
  const [summary, setSummary] = useState('');
  const [codeExcerpt, setCodeExcerpt] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/submissions', 'POST', { rubricId: rubricId || rubrics[0]?._id, projectName, summary, codeExcerpt });
      setProjectName('');
      setSummary('');
      setCodeExcerpt('');
      await reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function draft(id) {
    if (busyId) return;
    setBusyId(id);
    setError('');
    try {
      await api(`/submissions/${id}/reviews`, 'POST');
      openReviews(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <section>
      <form onSubmit={create}>
        <h2>New submission</h2>
        {rubrics.length === 0 && <p>Create a rubric first.</p>}
        <label>
          Rubric
          <select value={rubricId || rubrics[0]?._id || ''} onChange={(e) => setRubricId(e.target.value)}>
            {rubrics.map((r) => (
              <option key={r._id} value={r._id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Project name
          <input required value={projectName} onChange={(e) => setProjectName(e.target.value)} />
        </label>
        <label>
          Summary
          <textarea required rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </label>
        <label>
          Code excerpt (optional)
          <textarea rows={5} value={codeExcerpt} onChange={(e) => setCodeExcerpt(e.target.value)} />
        </label>
        <button disabled={rubrics.length === 0}>Save submission</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <h2>Submissions</h2>
      {submissions.length === 0 && <p>No submissions yet.</p>}
      {submissions.map((s) => (
        <article key={s._id}>
          <strong>{s.projectName}</strong> <small>({s.status})</small>
          <p>{s.summary}</p>
          <button disabled={!!busyId} onClick={() => draft(s._id)}>
            {busyId === s._id ? 'Drafting...' : 'Draft AI review'}
          </button>{' '}
          <button className="plain" onClick={() => openReviews(s._id)}>
            View reviews
          </button>
        </article>
      ))}
    </section>
  );
}
