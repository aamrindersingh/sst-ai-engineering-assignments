import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canSend, initialState, reducer, titleFrom } from '../src/chatState.js';

const start = () => initialState('a');
const chatOf = (s, id) => s.chats.find((c) => c.id === id);

test('starts with one empty active chat', () => {
  const s = start();
  assert.equal(s.chats.length, 1);
  assert.equal(s.activeId, 'a');
});

test('new chat gets its own id and becomes active, reusing an empty one', () => {
  let s = reducer(start(), { type: 'send', id: 'a', text: 'hi' });
  s = reducer(s, { type: 'reply', id: 'a', text: 'hello' });
  s = reducer(s, { type: 'new', id: 'b' });
  assert.equal(s.activeId, 'b');
  assert.equal(s.chats.length, 2);
  s = reducer(s, { type: 'new', id: 'c' });
  assert.equal(s.chats.length, 2);
  assert.equal(s.activeId, 'b');
});

test('send adds the message, sets the title and blocks a second send', () => {
  let s = reducer(start(), { type: 'send', id: 'a', text: '  explain closures  ' });
  const chat = chatOf(s, 'a');
  assert.equal(chat.pending, true);
  assert.equal(chat.title, 'explain closures');
  assert.deepEqual(chat.messages, [{ role: 'user', content: 'explain closures' }]);
  const again = reducer(s, { type: 'send', id: 'a', text: 'more' });
  assert.equal(again, s);
});

test('empty input is not sent', () => {
  assert.equal(canSend(chatOf(start(), 'a'), '   '), false);
  const s = start();
  assert.equal(reducer(s, { type: 'send', id: 'a', text: '  ' }), s);
});

test('a reply lands in the chat that asked, even after switching', () => {
  let s = reducer(start(), { type: 'send', id: 'a', text: 'question for a' });
  s = reducer(s, { type: 'new', id: 'b' });
  s = reducer(s, { type: 'send', id: 'b', text: 'question for b' });
  s = reducer(s, { type: 'reply', id: 'a', text: 'answer for a' });
  assert.equal(s.activeId, 'b');
  assert.deepEqual(chatOf(s, 'a').messages.map((m) => m.content), ['question for a', 'answer for a']);
  assert.deepEqual(chatOf(s, 'b').messages.map((m) => m.content), ['question for b']);
  assert.equal(chatOf(s, 'b').pending, true);
});

test('a failure never becomes an assistant message and the prompt comes back', () => {
  let s = reducer(start(), { type: 'send', id: 'a', text: 'will fail' });
  s = reducer(s, { type: 'fail', id: 'a', message: 'could not reach the server' });
  const chat = chatOf(s, 'a');
  assert.equal(chat.pending, false);
  assert.equal(chat.messages.length, 0);
  assert.equal(chat.error, 'could not reach the server');
  assert.equal(chat.draft, 'will fail');
  assert.equal(chat.title, 'New chat');
});

test('a failure keeps earlier messages and a later send clears the error', () => {
  let s = reducer(start(), { type: 'send', id: 'a', text: 'one' });
  s = reducer(s, { type: 'reply', id: 'a', text: 'two' });
  s = reducer(s, { type: 'send', id: 'a', text: 'three' });
  s = reducer(s, { type: 'fail', id: 'a', message: 'boom' });
  assert.equal(chatOf(s, 'a').messages.length, 2);
  assert.equal(chatOf(s, 'a').title, 'one');
  s = reducer(s, { type: 'send', id: 'a', text: 'three' });
  assert.equal(chatOf(s, 'a').error, '');
});

test('select ignores unknown ids', () => {
  const s = start();
  assert.equal(reducer(s, { type: 'select', id: 'zzz' }), s);
});

test('removing the active chat moves to another, removing the last makes a fresh one', () => {
  let s = reducer(start(), { type: 'send', id: 'a', text: 'x' });
  s = reducer(s, { type: 'reply', id: 'a', text: 'y' });
  s = reducer(s, { type: 'new', id: 'b' });
  s = reducer(s, { type: 'remove', id: 'b', fallbackId: 'f' });
  assert.equal(s.activeId, 'a');
  s = reducer(s, { type: 'remove', id: 'a', fallbackId: 'f' });
  assert.equal(s.chats.length, 1);
  assert.equal(s.activeId, 'f');
});

test('long titles are shortened', () => {
  assert.equal(titleFrom('x'.repeat(60)).length, 43);
  assert.equal(titleFrom('a   b\nc'), 'a b c');
});
