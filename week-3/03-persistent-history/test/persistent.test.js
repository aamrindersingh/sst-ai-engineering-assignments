import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createApp } from '../src/app.js';
import ConversationModel from '../src/models/Conversation.js';
import MessageModel from '../src/models/Message.js';
import { createRepo, makeTitle } from '../src/repo.js';
import { createTutorService } from '../src/tutorService.js';
import { fakeLlm, fakeModels } from '../testkit/fakes.js';

async function boot(llmOptions) {
  const db = fakeModels();
  const repo = createRepo(db);
  const llm = fakeLlm(llmOptions);
  const tutor = createTutorService({ llm, repo });
  const server = await new Promise((r) => {
    const s = createApp({ tutor, repo }).listen(0, () => r(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, options) => {
    const res = await fetch(base + path, options);
    return { status: res.status, body: await res.json() };
  };
  return {
    db,
    llm,
    repo,
    tutor,
    chat: (conversationId, prompt) =>
      call('/api/tutor/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ conversationId, prompt }),
      }),
    get: (path) => call(path),
    close: () => new Promise((r) => server.close(r)),
  };
}

test('schemas: string conversation id and the compound message index', () => {
  assert.equal(ConversationModel.schema.path('_id').instance, 'String');
  assert.equal(MessageModel.schema.path('conversationId').instance, 'String');
  assert.equal(MessageModel.schema.path('_id').instance, 'ObjectId');
  const keys = MessageModel.schema.indexes().map(([fields]) => Object.keys(fields).join(','));
  assert.ok(keys.includes('conversationId,createdAt,_id'));
});

test('title is the first prompt trimmed to 100 characters', () => {
  assert.equal(makeTitle('  hello   there '), 'hello there');
  assert.equal(makeTitle('x'.repeat(250)).length, 100);
});

test('a turn is saved after the answer and the title stays the first prompt', async () => {
  const t = await boot({ reply: (input) => `answer ${input.length}` });
  const first = await t.chat('c1', 'Explain closures');
  assert.equal(first.status, 200);
  await t.chat('c1', 'Simplify the previous example');
  assert.equal(t.db.conversations.length, 1);
  assert.equal(t.db.conversations[0].title, 'Explain closures');
  assert.equal(t.db.messages.length, 4);
  await t.close();
});

test('history survives a restart and feeds the model in order', async () => {
  const t = await boot();
  await t.chat('c1', 'first question');
  const tutor2 = createTutorService({ llm: t.llm, repo: createRepo(t.db) });
  await tutor2.chat('c1', 'second question');
  const input = t.llm.seen.at(-1);
  assert.deepEqual(input.map((m) => m.role), ['system', 'user', 'assistant', 'user']);
  assert.equal(input[1].content, 'first question');
  assert.equal(input.at(-1).content, 'second question');
  assert.deepEqual(Object.keys(input[1]).sort(), ['content', 'role']);
  await t.close();
});

test('two conversations never share history', async () => {
  const t = await boot();
  await t.chat('a', 'about javascript');
  await t.chat('b', 'about python');
  await t.chat('a', 'again');
  const joined = t.llm.seen.at(-1).map((m) => m.content).join('|');
  assert.match(joined, /javascript/);
  assert.doesNotMatch(joined, /python/);
  await t.close();
});

test('messages keep order even when timestamps tie', async () => {
  const t = await boot();
  const when = new Date(1000);
  await t.db.Message.insertMany([
    { conversationId: 'x', role: 'user', content: '1', createdAt: when },
    { conversationId: 'x', role: 'assistant', content: '2', createdAt: when },
    { conversationId: 'x', role: 'user', content: '3', createdAt: when },
  ]);
  const rows = await t.repo.history('x');
  assert.deepEqual(rows.map((r) => r.content), ['1', '2', '3']);
  await t.close();
});

test('list is newest first and messages 404 for an unknown id', async () => {
  const t = await boot();
  await t.chat('old', 'one');
  await new Promise((r) => setTimeout(r, 5));
  await t.chat('new', 'two');
  const list = await t.get('/api/conversations');
  assert.deepEqual(list.body.map((c) => c.id), ['new', 'old']);
  assert.equal(list.body[0].title, 'two');
  const msgs = await t.get('/api/conversations/old/messages');
  assert.deepEqual(msgs.body.map((m) => m.role), ['user', 'assistant']);
  assert.equal((await t.get('/api/conversations/nope/messages')).status, 404);
  assert.equal((await t.get('/api/conversations/bad id/messages')).status, 400);
  await t.close();
});

test('invalid input gives 400 and nothing is saved', async () => {
  const t = await boot();
  assert.equal((await t.chat('', 'hi')).status, 400);
  assert.equal((await t.chat('c1', '  ')).status, 400);
  assert.equal(t.db.messages.length, 0);
  assert.equal(t.llm.seen.length, 0);
  await t.close();
});

test('provider failure gives 502 and saves nothing', async () => {
  const bad = await boot({ fail: true });
  assert.equal((await bad.chat('c1', 'hi')).status, 502);
  assert.equal(bad.db.conversations.length, 0);
  assert.equal(bad.db.messages.length, 0);
  await bad.close();
  const empty = await boot({ reply: '  ' });
  assert.equal((await empty.chat('c1', 'hi')).status, 502);
  assert.equal(empty.db.messages.length, 0);
  await empty.close();
});

test('database failure gives 500', async () => {
  const t = await boot();
  t.db.state.failWrites = true;
  assert.equal((await t.chat('c1', 'hi')).status, 500);
  t.db.state.failWrites = false;
  t.db.state.failReads = true;
  assert.equal((await t.chat('c1', 'hi')).status, 500);
  assert.equal((await t.get('/api/conversations')).status, 500);
  await t.close();
});
