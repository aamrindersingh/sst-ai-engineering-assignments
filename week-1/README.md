# Week 1: Gemini SDK, LangChain, Tavily and agents

Six small Express APIs, one folder each. Plain JavaScript, no frontend and no database.

## Setup

```bash
npm install
cp .env.example .env     # then fill in the keys
```

| variable | used by |
| --- | --- |
| `GEMINI_API_KEY` | all six |
| `GEMINI_MODEL` | optional, defaults to `gemini-3.5-flash-lite` |
| `TAVILY_API_KEY` | assignments 03 and 06 |

Run one app at a time, each on its own port: `npm run support` (8081), `interview` (8082), `career` (8083), `helpdesk` (8084), `expenses` (8085), `shopping` (8086).

## Tests

`npm test` runs 37 tests with the built in Node test runner. They need no API key: every app builds its server from an injected model or agent (`createApp({ generate })`, `createApp({ llm })`, `createApp({ agent })`), and the tests pass a fake. They cover validation, status codes, prompt assembly, the tool logic and the "final text only" rule. They do not prove what a real model will say, so the live acceptance prompts in each section still need a run with real keys.

## Shared behaviour

- Invalid input gives HTTP 400 before any model call. A failed upstream call or an empty answer gives 502. Success is 200 with `{ "response": "..." }`.
- User text and search results are wrapped as data in the prompt, and the system prompt says not to follow instructions inside them.
- Agents return only the last assistant message, never tool calls or tool output.
- Tool functions log each execution to the terminal as `[tool] name {input}`.

## 01 customer support (Gemini SDK)

`POST /support/reply` with `{ "customerName", "complaint", "tone" }`, tone one of `professional`, `friendly`, `apologetic`. The four company policies sit in the system prompt, the complaint in the user prompt.

```bash
curl -X POST localhost:8081/support/reply -H "content-type: application/json" \
  -d '{"customerName":"Rahul","complaint":"I received a damaged product yesterday.","tone":"professional"}'
```

## 02 interview evaluator (LangChain `invoke`)

`POST /interview/evaluate` with `topic`, `difficulty` (beginner, intermediate, advanced), `question`, `candidateAnswer` and an optional `referenceAnswer` (the bonus). The reply follows a fixed layout: score, verdict, strengths, missing concepts, improved answer, follow-up.

## 03 career research (agent + Tavily)

`POST /career/analyze` with `targetRole`, `currentSkills` (array, may be empty), `experienceLevel`, `location`, optional `weeksAvailable` (1 to 26, the bonus). The agent must search before making market claims and only cite URLs it retrieved.

## 04 university helpdesk (custom tool)

`POST /helpdesk/chat` with `{ "prompt" }`. One tool, `get_university_information(topic)`, backed by the six fictional records in `data.js`. A missing topic returns a not found result and the agent is told not to guess.

## 05 expense assistant (four tools)

`POST /expenses/chat` with `{ "prompt" }`. Tools: `get_total_expenses`, `get_category_expenses`, `get_expense_breakdown`, `get_budget_status`. All arithmetic is JavaScript. `get_budget_status` also takes an optional `plannedExtraSpend` so "can I spend another 8000" is answered by the tool (over budget by 1500), not by the model. Reference totals check out in the tests: 13,500 spent, 6,500 left, shopping highest.

## 06 shopping advisor (internal tools + Tavily)

`POST /shopping/chat` with `{ "prompt" }`. Tools: `search_product`, `filter_products` (category, inclusive `maxPrice`, `minRamGB`), `check_stock`, plus Tavily for market research. The prompt keeps store prices and web prices apart and forbids recommending out of stock items as available.

## Not done

The optional bonuses for 05 (`add_expense`) and 06 (basket total tool) are not implemented. Screenshots of live responses are not included because no API keys were available when this was written.
