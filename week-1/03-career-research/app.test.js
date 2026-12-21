import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fakeAgent } from '../shared/fakeAgent.js';
import { startApp } from '../shared/testing.js';
import { buildPrompt, createApp } from './app.js';

const valid = {
  targetRole: 'Backend Developer',
  currentSkills: ['JavaScript', 'Node.js', 'Express', 'MongoDB'],
  experienceLevel: 'Fresher',
  location: 'India',
};

test('returns only the final agent text', async () => {
  const api = await startApp(createApp({ agent: fakeAgent('Roadmap text') }));
  const { status, body } = await api.post('/career/analyze', valid);
  await api.close();
  assert.equal(status, 200);
  assert.deepEqual(body, { response: 'Roadmap text' });
});

test('the agent prompt carries role, skills, level and location', async () => {
  const record = [];
  const api = await startApp(createApp({ agent: fakeAgent('ok', record) }));
  await api.post('/career/analyze', { ...valid, weeksAvailable: 8 });
  await api.close();
  const text = record[0].messages[0].content;
  assert.match(text, /Backend Developer/);
  assert.match(text, /Node\.js/);
  assert.match(text, /India/);
  assert.match(text, /Weeks available: 8/);
});

test('empty skills are allowed and described', () => {
  assert.match(buildPrompt({ ...valid, currentSkills: [] }), /none yet/);
});

test('validation errors never reach the agent', async () => {
  const record = [];
  const api = await startApp(createApp({ agent: fakeAgent('ok', record) }));
  const bad = [
    { ...valid, targetRole: '' },
    { ...valid, currentSkills: 'JavaScript' },
    { ...valid, currentSkills: ['ok', 3] },
    { ...valid, location: undefined },
    { ...valid, weeksAvailable: 0 },
  ];
  for (const body of bad) assert.equal((await api.post('/career/analyze', body)).status, 400);
  await api.close();
  assert.equal(record.length, 0);
});

test('agent failure and empty answer give 502', async () => {
  let api = await startApp(createApp({ agent: fakeAgent(new Error('search failed')) }));
  assert.equal((await api.post('/career/analyze', valid)).status, 502);
  await api.close();
  api = await startApp(createApp({ agent: fakeAgent('') }));
  assert.equal((await api.post('/career/analyze', valid)).status, 502);
  await api.close();
});
