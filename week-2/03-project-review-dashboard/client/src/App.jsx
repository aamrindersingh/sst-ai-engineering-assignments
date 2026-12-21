import React, { useEffect, useState } from 'react';

import { api } from './api.js';
import ReviewsPage from './pages/ReviewsPage.jsx';
import RubricsPage from './pages/RubricsPage.jsx';
import SubmissionsPage from './pages/SubmissionsPage.jsx';

const pages = ['Rubrics', 'Submissions', 'Reviews'];

export default function App() {
  const [page, setPage] = useState('Rubrics');
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const [r, s] = await Promise.all([api('/rubrics'), api('/submissions')]);
      setRubrics(r);
      setSubmissions(s);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openReviews(id) {
    setSelected(id);
    setPage('Reviews');
  }

  return (
    <main>
      <h1>Project review dashboard</h1>
      <nav>
        {pages.map((name) => (
          <button key={name} className={page === name ? 'active' : ''} onClick={() => setPage(name)}>
            {name}
          </button>
        ))}
      </nav>
      {error && <p role="alert" className="error">{error}</p>}
      {page === 'Rubrics' && <RubricsPage rubrics={rubrics} reload={load} />}
      {page === 'Submissions' && (
        <SubmissionsPage rubrics={rubrics} submissions={submissions} reload={load} openReviews={openReviews} />
      )}
      {page === 'Reviews' && (
        <ReviewsPage submissions={submissions} selected={selected} setSelected={setSelected} reload={load} />
      )}
    </main>
  );
}
