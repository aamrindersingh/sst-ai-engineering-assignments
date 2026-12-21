# Week 2, assignment 1: preview, edit and confirm AI study plans

Extension of StudyPilot. The existing "Generate with AI" button saved a plan straight away. It is replaced by a preview flow.

## Endpoints (both need a signed in user, like the rest of `/api`)

`POST /api/plans/preview` with `{ "goalId" }`

- Loads the goal from MongoDB for the current user. Hours and deadline never come from the client.
- Counts inclusive UTC calendar days (`server/services/planDays.js`). A deadline four days out is 5 days. A past deadline or more than 30 days gives 400 before any model call.
- Calls the existing `generateStudyPlan`, so the planner prompt and model are reused.
- Returns `{ goalId, days, availableHours, goalVersion, generatedPlan }`. `goalVersion` is the goal's `updatedAt` as an ISO string. Nothing is saved.

`POST /api/plans/confirm` with `{ goalId, goalVersion, generatedPlan }`

- Rejects blank text or text over 50,000 characters (400), unknown goals (404), a deadline that is no longer valid (400), and a goal edited after the preview (409, request a new preview).
- Saves one `StudyPlan` with `source: "ai"`. The text is the student approved draft, it may have been edited, so it is not presented as raw model output.

| status | meaning |
| --- | --- |
| 400 | bad id, bad body, past or over 30 day deadline |
| 404 | goal not found |
| 409 | goal changed since the preview |
| 502 | model failed or returned nothing |
| 500 | database error |

## Client

`client/src/pages/Plans.jsx` now has Preview AI plan, an editable preview panel, Confirm and save, Regenerate and Discard. Preview and regenerate never write to the database.

## Tests

```bash
cd server
npm install
node --test test/planPreview.test.js
```

The 12 tests run the controller with fake `Goal`, `Plan` and `generate` objects and a fixed clock, so they need neither MongoDB nor an API key. They cover the 5 day and 7.5 hour example, a same day deadline, the 30 day limit, no model call on invalid dates, no saves on preview or regenerate, 404, 500, 502, 409 and the validation of confirm.

Not run: the live flow against a real MongoDB and Gemini key.
