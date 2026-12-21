# Project review dashboard (week 2, assignment 3)

A teaching assistant saves a rubric, adds a student's project summary and optional code excerpt, asks the AI for a draft review, then edits and approves it before it counts as released feedback.

## Run

```bash
cd server
cp .env.example .env        # MONGODB_URI, GEMINI_API_KEY
npm install
npm start                   # http://localhost:8003

cd ../client
npm install
npm run dev                 # http://localhost:5173
```

## API

| method and path | result |
| --- | --- |
| `POST /api/rubrics` | 201, needs `title`, `assignmentInstructions`, `criteria` (array of `{ name, description }`) |
| `GET /api/rubrics` | 200 |
| `POST /api/submissions` | 201, needs `rubricId`, `projectName`, `summary`, optional `codeExcerpt`, 404 for an unknown rubric |
| `GET /api/submissions` | 200 |
| `POST /api/submissions/:id/reviews` | 201 draft review, status `draft`, no `finalFeedback` |
| `GET /api/submissions/:id/reviews` | 200 drafts and approved reviews |
| `PATCH /api/reviews/:id/approve` | body `{ finalFeedback }`, 200 and status `approved` |

Errors: 400 invalid id or text, 404 missing record, 409 approving a review that is already approved, 502 model failure, 500 database failure.

## Design notes

- Models use references: `Submission.rubricId` and `Review.submissionId`.
- `server/prompts/reviewer.js` keeps the two sides apart. The rubric, instructions and rules are the system prompt. The summary and code excerpt are put in the user message inside quotes, and the rules say they are untrusted data, so a code comment like "ignore the rubric" has no authority.
- The prompt asks for observations, missing evidence and suggestions per criterion, forbids inventing test results, files or grades, and tells the model to write "Insufficient evidence" when something cannot be judged, for example when only a summary was supplied.
- A draft is stored in `draftFeedback`. Approval writes the instructor's text to `finalFeedback` and sets the status, so the original draft is kept. The approval update is conditional on the status still being `draft`, so a second approval is rejected with 409 and cannot overwrite the first.
- A failed model call throws before anything is saved.

## Tests

```bash
cd server && npm test
```

11 tests with in memory fakes (no MongoDB, no key): rubric and submission validation, the 404s, draft is not approved, edit then approve keeps both texts, approve twice gives 409, 502 creates no review, listing per submission, and the prompt rules. The client was checked with `vite build`. Not run: a live session with MongoDB and Gemini.
