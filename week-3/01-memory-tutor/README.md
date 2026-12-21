# memory tutor

a small tutor api that remembers each conversation separately. history lives in memory on the server, keyed by a conversation id sent by the client.

## run

```
npm install
cp .env.example .env
npm start
npm test
```

put a `GOOGLE_API_KEY` in `.env` to talk to the real model. tests use a fake model so they need no key.

## the three stages

each stage is a small script in `demos/` that uses a fake model which prints what it receives.

1. `npm run demo:stateless` sends only the current question. the second question has no idea about the first.
2. `npm run demo:array` keeps one shared array. follow ups work, but every user shares the same memory, so two chats leak into each other.
3. `npm run demo:map` keeps a `Map` from conversation id to messages. chats stay separate. this is what the server uses.

the output of all three is saved in `docs/trace.txt`.

## api

`POST /api/tutor/chat`

```
{ "conversationId": "chat-1", "prompt": "Explain closures" }
```

returns `{ "conversationId": "chat-1", "response": "..." }`.

- 400 for a missing or invalid id, or an empty prompt
- 502 when the model fails or returns nothing

`DELETE /api/tutor/conversations/:id` clears one conversation and returns 204.

ids may use letters, digits, `_` and `-`, up to 100 characters.

## how a turn works

the model input is `[system, ...history, user]`. the new question is added once, at the end. the question and the answer are saved only after the model answers, so a failed call leaves the history as it was.

## limits

- history is lost when the server restarts (week 3 part 3 fixes that)
- a conversation id is not a login, anyone who knows it can read that chat
- history grows without a cap, so long chats get slower and costlier
- two requests for the same id at the same time can interleave
- live model calls were not run here, only the fake model tests
