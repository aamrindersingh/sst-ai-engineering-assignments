import React, { useEffect, useState } from 'react';

import { api } from './api.js';
import FeedbackPage from './pages/FeedbackPage.jsx';
import PracticePage from './pages/PracticePage.jsx';
import ProfilesPage from './pages/ProfilesPage.jsx';

const pages = ['Profiles', 'Practice', 'Feedback'];

export default function App() {
  const [page, setPage] = useState('Profiles');
  const [profiles, setProfiles] = useState([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');

  async function loadProfiles() {
    try {
      const list = await api('/profiles');
      setProfiles(list);
      setSelected((current) => current || list[0]?._id || '');
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    loadProfiles();
  }, []);

  return (
    <main>
      <h1>Interview prep workspace</h1>
      <nav>
        {pages.map((name) => (
          <button key={name} className={page === name ? 'active' : ''} onClick={() => setPage(name)}>
            {name}
          </button>
        ))}
      </nav>
      {error && <p role="alert" className="error">{error}</p>}
      {page === 'Profiles' && <ProfilesPage profiles={profiles} reload={loadProfiles} />}
      {page === 'Practice' && (
        <PracticePage profiles={profiles} selected={selected} setSelected={setSelected} />
      )}
      {page === 'Feedback' && (
        <FeedbackPage profiles={profiles} selected={selected} setSelected={setSelected} />
      )}
    </main>
  );
}
