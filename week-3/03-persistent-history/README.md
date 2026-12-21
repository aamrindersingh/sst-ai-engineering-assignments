# persistent history

the memory tutor with its history stored in mongodb, so chats survive a server restart.

## run

```
npm install
cp .env.example .env
npm start
npm test
```

fill `GEMINI_API_KEY` and `MONGODB_URI` in `.env`. tests use fake models and a fake database, so they need neither.

## data

- `Conversation`: `_id` is the string id from the client, `title` is the first prompt trimmed to 100 characters, plus `createdAt` and `updatedAt`
- `Message`: normal ObjectId `_id`, `conversationId` (string), `role` (`user` or `assistant`), `content`, `createdAt`
- index on `conversationId, createdAt, _id` so a chat reads back in order, with `_id` breaking ties
- the two messages of a turn get timestamps one millisecond apart

## api

- `POST /api/tutor/chat` with `{ conversationId, prompt }` returns `{ conversationId, response }`
- `GET /api/conversations` lists chats, most recently updated first
- `GET /api/conversations/:id/messages` returns the messages in order, 404 for an unknown id

errors: 400 for bad input, 502 when the model fails or answers with nothing, 500 for a database problem.

## how a turn works

1. load the history with `lean()` and a projection of only `role` and `content`
2. call the model with `[system, ...history, user]`
3. only after a good answer, upsert the conversation (the title is set on insert only, so it never changes) and save both messages

a failed model call saves nothing, so there are no half turns.

## limits

- a conversation id is not authentication, anyone who knows it can read or continue that chat
- two requests for the same id at once can read the same history and save interleaved turns
- the whole history is sent every time, so long chats cost more and can pass the model limit
- if the conversation write works and the message write fails, a conversation row can exist with no messages
- not run against a real mongodb or the live model here, tests use fakes
