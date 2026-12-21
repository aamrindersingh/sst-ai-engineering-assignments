import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createApp } from '../src/app.js';
import { createHistoryStore } from '../src/historyStore.js';
import { systemPrompt } from '../src/prompt.js';
import { buildMessages, createTutorService } from '../src/tutorService.js';
import { validId, validPrompt } from '../src/validate.js';

function boot({ reply = 'ok', fail = false } = {}) {
  const seen = [];
  const llm = {
    invoke: async (messages) => {
      seen.push(messages);
      if (fail) throw new Error('provider down');
      return { content: typeof reply === 'function' ? reply(messages) : reply };
    },
  };
  const store = createHistoryStore();
  const tutor = createTutorService({ llm, store });
  return { tutor, store, seen };
}

async function serve(tutor) {
  const server = await new Promise((r) => {
    const s = createApp({ tutor }).listen(0, () => r(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    async chat(conversationId, prompt) {
      const res = await fetch(`${base}/api/tutor/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ conversationId, prompt }),
      });
      return { status: res.status, body: await res.json() };
    },
    async raw(body) {
      const res = await fetch(`${base}/api/tutor/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
      return { status: res.status, body: await res.json() };
    },
    async remove(id) {
      return (await fetch(`${base}/api/tutor/conversations/${id}`, { method: 'DELETE' })).status;
    },
    close: () => new Promise((r) => server.close(r)),
  };
}

test('model input order: system, history, then the new prompt exactly once', () => {
  const history = [
    { role: 'user', content: 'a' },
    { role: 'assistant', content: 'b' },
  ];
  const messages = buildMessages(history, 'c');
  assert.deepEqual(messages.map((m) => m.role), ['system', 'user', 'assistant', 'user']);
  assert.equal(messages[0].content, systemPrompt);
  assert.equal(messages.filter((m) => m.content === 'c').length, 1);
});

test('chat A and chat B stay separate', async () => {
  const { tutor, seen } = boot();
  await tutor.chat('a', 'My preferred language is JavaScript.');
  await tutor.chat('b', 'My preferred language is Python.');
  await tutor.chat('a', 'Which language?');
  const lastForA = seen.at(-1).map((m) => m.content).join('|');
  assert.match(lastForA, /JavaScript/);
  assert.doesNotMatch(lastForA, /Python/);
  await tutor.chat('b', 'Which language?');
  const lastForB = seen.at(-1).map((m) => m.content).join('|');
  assert.match(lastForB, /Python/);
  assert.doesNotMatch(lastForB, /JavaScript/);
});

test('a follow up gets the previous assistant message', async () => {
  const { tutor, seen } = boot({ reply: (m) => `answer ${m.length}` });
  await tutor.chat('a', 'Explain closures with an example.');
  await tutor.chat('a', 'Simplify the previous example.');
  const input = seen.at(-1);
  assert.equal(input.at(-2).role, 'assistant');
  assert.match(input.at(-2).content, /^answer 2$/);
});

test('clearing one conversation leaves the others alone', async () => {
  const { tutor, seen } = boot();
  await tutor.chat('a', 'one');
  await tutor.chat('b', 'two');
  tutor.clear('a');
  await tutor.chat('a', 'again');
  assert.equal(seen.at(-1).length, 2);
  await tutor.chat('b', 'still there?');
  assert.equal(seen.at(-1).length, 4);
});

test('history is only stored after a good answer', async () => {
  const failing = boot({ fail: true });
  await assert.rejects(() => failing.tutor.chat('a', 'hello'));
  assert.equal(failing.store.get('a').length, 0);
  const empty = boot({ reply: '  ' });
  await assert.rejects(() => empty.tutor.chat('a', 'hello'));
  assert.equal(empty.store.get('a').length, 0);
});

test('a new store (restart) has no histories', () => {
  const first = createHistoryStore();
  first.addTurn('a', 'x', 'y');
  assert.equal(first.size(), 1);
  assert.equal(createHistoryStore().size(), 0);
});

test('id and prompt rules', () => {
  for (const ok of ['chat-1', 'a_b', 'x'.repeat(100), crypto.randomUUID()]) assert.equal(validId(ok), true);
  for (const bad of ['', ' ', 'a b', 'a/b', 'x'.repeat(101), undefined, 5, {}]) assert.equal(validId(bad), false);
  assert.equal(validPrompt('hi'), true);
  for (const bad of ['', '   ', 'x'.repeat(4001), null, 3]) assert.equal(validPrompt(bad), false);
});

test('http: 200 shape, 400 for missing id or empty prompt, 502 and a clean history on failure', async () => {
  const good = boot({ reply: 'a closure remembers its scope' });
  let api = await serve(good.tutor);
  const ok = await api.chat('chat-1', 'Explain closures');
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body, { conversationId: 'chat-1', response: 'a closure remembers its scope' });
  assert.equal((await api.chat('', 'hi')).status, 400);
  assert.equal((await api.chat('chat-1', '   ')).status, 400);
  assert.equal((await api.raw('{ bad')).status, 400);
  await api.close();

  const bad = boot({ fail: true });
  api = await serve(bad.tutor);
  assert.equal((await api.chat('chat-1', 'hi')).status, 502);
  assert.equal(bad.store.get('chat-1').length, 0);
  await api.close();
});

test('http: delete returns 204 and the id starts empty again', async () => {
  const { tutor, seen } = boot();
  const api = await serve(tutor);
  await api.chat('chat-1', 'first');
  assert.equal(await api.remove('chat-1'), 204);
  await api.chat('chat-1', 'second');
  assert.equal(seen.at(-1).length, 2);
  assert.equal(await api.remove('bad id'), 400);
  await api.close();
});
