import React from 'react';

export default function ProfilePicker({ profiles, selected, setSelected }) {
  if (profiles.length === 0) return <p>Create a profile first.</p>;
  return (
    <label>
      Profile
      <select value={selected} onChange={(e) => setSelected(e.target.value)}>
        {profiles.map((p) => (
          <option key={p._id} value={p._id}>
            {p.role} ({p.experienceLevel})
          </option>
        ))}
      </select>
    </label>
  );
}
