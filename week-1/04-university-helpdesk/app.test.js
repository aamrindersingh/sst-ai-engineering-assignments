import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fakeAgent } from '../shared/fakeAgent.js';
import { startApp } from '../shared/testing.js';
import { createApp, systemPrompt } from './app.js';
import { lookupTopic } from './data.js';
import { getUniversityInformation } from './tool.js';

test('lookup finds each stored topic', () => {
  for (const topic of ['attendance', 'examination', 'fees', 'library', 'assignments', 'scholarship']) {
    assert.equal(lookupTopic(topic).found, true);
  }
});

test('lookup is forgiving about case, spaces and wording', () => {
  assert.equal(lookupTopic('  Fees ').topic, 'fees');
  assert.equal(lookupTopic('exam').topic, 'examination');
  assert.equal(lookupTopic('library hours').topic, 'library');
});

test('lookup does not invent an answer', () => {
  const result = lookupTopic('hostel wifi password');
  assert.equal(result.found, false);
  assert.doesNotMatch(JSON.stringify(result), /password is/i);
});

test('the langchain tool wraps the lookup', async () => {
  const out = JSON.parse(await getUniversityInformation.invoke({ topic: 'fees' }));
  assert.match(out.information, /December 5/);
  assert.equal(getUniversityInformation.name, 'get_university_information');
  await assert.rejects(() => getUniversityInformation.invoke({ topic: 5 }));
});

test('endpoint validates and returns only the final text', async () => {
  const api = await startApp(createApp({ agent: fakeAgent('Below the required 75%.') }));
  assert.equal((await api.post('/helpdesk/chat', { prompt: '' })).status, 400);
  assert.equal((await api.post('/helpdesk/chat', {})).status, 400);
  const { status, body } = await api.post('/helpdesk/chat', { prompt: 'Is 70% attendance enough?' });
  await api.close();
  assert.equal(status, 200);
  assert.deepEqual(body, { response: 'Below the required 75%.' });
});

test('agent failure gives 502', async () => {
  const api = await startApp(createApp({ agent: fakeAgent(new Error('boom')) }));
  assert.equal((await api.post('/helpdesk/chat', { prompt: 'hello' })).status, 502);
  await api.close();
});

test('prompt forbids guessing and guaranteeing', () => {
  assert.match(systemPrompt, /never invent/);
  assert.match(systemPrompt, /eligible to apply/);
});
