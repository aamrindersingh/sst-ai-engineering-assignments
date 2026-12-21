import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { startApp } from '../shared/testing.js';
import { buildSystemPrompt, createApp } from './app.js';

const calls = [];
let mode = 'ok';
let api;

before(async () => {
  const generate = async (input) => {
    calls.push(input);
    if (mode === 'fail') throw new Error('provider down');
    if (mode === 'empty') return '   ';
    return 'Dear customer, thanks for writing.';
  };
  api = await startApp(createApp({ generate }));
});

after(() => api.close());

const valid = { customerName: 'Rahul', complaint: 'I received a damaged product yesterday.', tone: 'professional' };

test('valid request returns only the response text', async () => {
  mode = 'ok';
  const { status, body } = await api.post('/support/reply', valid);
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(body), ['response']);
});

test('policies and tone are in the system prompt, complaint stays in the user prompt', async () => {
  mode = 'ok';
  calls.length = 0;
  await api.post('/support/reply', { ...valid, tone: 'apologetic' });
  const call = calls.at(-1);
  assert.match(call.system, /apologetic/);
  assert.match(call.system, /seven days of delivery/);
  assert.match(call.system, /only before shipment/);
  assert.match(call.prompt, /damaged product/);
  assert.doesNotMatch(call.system, /damaged product/);
});

test('empty complaint is rejected before the model is called', async () => {
  calls.length = 0;
  const { status } = await api.post('/support/reply', { ...valid, complaint: '  ' });
  assert.equal(status, 400);
  assert.equal(calls.length, 0);
});

test('unknown tone and missing fields give 400', async () => {
  assert.equal((await api.post('/support/reply', { ...valid, tone: 'angry' })).status, 400);
  assert.equal((await api.post('/support/reply', { complaint: 'x', tone: 'friendly' })).status, 400);
  assert.equal((await api.post('/support/reply', { ...valid, complaint: 42 })).status, 400);
});

test('malformed json gives 400', async () => {
  const { status } = await api.post('/support/reply', '{ not json');
  assert.equal(status, 400);
});

test('provider failure and empty answer give 502', async () => {
  mode = 'fail';
  assert.equal((await api.post('/support/reply', valid)).status, 502);
  mode = 'empty';
  assert.equal((await api.post('/support/reply', valid)).status, 502);
  mode = 'ok';
});

test('prompt tells the model not to promise compensation', () => {
  assert.match(buildSystemPrompt('friendly'), /Never invent/);
});
