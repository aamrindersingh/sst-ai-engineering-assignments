# multi chat ui

a react chat screen with several conversations, built for the memory tutor api in `../01-memory-tutor`.

## run

```
cd ../01-memory-tutor && npm start
cd ../02-multi-chat-ui && npm install && npm run dev
```

vite proxies `/api` to `http://localhost:8004`. `npm test` checks the state logic, `npm run build` makes a production bundle.

## how it works

- every new chat gets an id from `crypto.randomUUID()`, and that id is the `conversationId` sent to the server
- the sidebar lists the local chats, each with `{ id, title, messages }` plus a pending flag and an error
- the title is the first question, shortened
- all state changes go through one reducer in `src/chatState.js`, which is tested without a browser
- a reply is saved by the id of the chat that asked, so switching chats while waiting never puts an answer in the wrong place
- a chat that is waiting blocks its own input and send button, other chats stay usable
- empty or whitespace input cannot be sent
- when a request fails, no assistant message is added. the error is shown, the question is removed from the log and put back in the input so it can be sent again
- deleting a chat also calls the delete endpoint on the server

## limits

- chats live in react state only, a page refresh starts over (the server keeps its own copy until it restarts, part 3 adds a database)
- not tested in a real browser or against the live model here
