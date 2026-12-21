import test from "node:test";
import assert from "node:assert/strict";
import { createPlanPreview } from "../controllers/planPreview.js";
import { checkWindow, inclusiveDays } from "../services/planDays.js";

const NOW = new Date("2026-12-10T15:30:00Z");
const GOAL_ID = "a".repeat(24);

function goalWith(overrides = {}) {
  return {
    _id: GOAL_ID,
    subject: "React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline: new Date("2026-12-14T00:00:00Z"),
    hoursPerDay: 1.5,
    proficiency: "Beginner",
    updatedAt: new Date("2026-12-09T10:00:00Z"),
    ...overrides,
  };
}

function setup({ goal = goalWith(), generate, goalError } = {}) {
  const created = [];
  const state = { generateCalls: 0, goal };
  const deps = {
    now: () => NOW,
    Goal: {
      findOne: async (query) => {
        if (goalError) throw new Error("db down");
        return state.goal && query._id === state.goal._id ? state.goal : null;
      },
    },
    Plan: {
      create: async (doc) => {
        created.push(doc);
        return { _id: "p1", ...doc };
      },
    },
    generate:
      generate ??
      (async () => {
        state.generateCalls++;
        return "Day 1: Hooks";
      }),
  };
  const handlers = createPlanPreview(deps);
  return { handlers, created, state };
}

function call(handler, body) {
  const req = { body, owner: "owner1" };
  const out = {};
  const res = {
    status(code) {
      out.status = code;
      return res;
    },
    json(payload) {
      out.status ??= 200;
      out.body = payload;
      return res;
    },
  };
  return handler(req, res).then(() => out);
}

test("a deadline four days away is five inclusive days", () => {
  assert.equal(inclusiveDays(new Date("2026-12-14T00:00:00Z"), NOW), 5);
  assert.equal(inclusiveDays(new Date("2026-12-10T23:59:00Z"), NOW), 1);
  assert.equal(inclusiveDays(new Date("2026-12-09T00:00:00Z"), NOW), 0);
});

test("window limits", () => {
  assert.equal(checkWindow(1), null);
  assert.equal(checkWindow(30), null);
  assert.match(checkWindow(0), /passed/);
  assert.match(checkWindow(31), /30 days/);
});

test("preview returns days, hours, version and text without saving", async () => {
  const { handlers, created } = setup();
  const out = await call(handlers.preview, { goalId: GOAL_ID });
  assert.equal(out.status, 200);
  assert.equal(out.body.days, 5);
  assert.equal(out.body.availableHours, 7.5);
  assert.equal(out.body.goalVersion, "2026-12-09T10:00:00.000Z");
  assert.equal(out.body.generatedPlan, "Day 1: Hooks");
  assert.equal(created.length, 0);
});

test("previewing twice still saves nothing", async () => {
  const { handlers, created, state } = setup();
  await call(handlers.preview, { goalId: GOAL_ID });
  await call(handlers.preview, { goalId: GOAL_ID });
  assert.equal(state.generateCalls, 2);
  assert.equal(created.length, 0);
});

test("deadline today is a one day plan", async () => {
  const { handlers } = setup({ goal: goalWith({ deadline: new Date("2026-12-10T00:00:00Z") }) });
  const out = await call(handlers.preview, { goalId: GOAL_ID });
  assert.equal(out.body.days, 1);
  assert.equal(out.body.availableHours, 1.5);
});

test("past and far deadlines give 400 and never call the model", async () => {
  for (const deadline of ["2026-12-01T00:00:00Z", "2027-02-01T00:00:00Z"]) {
    const { handlers, state } = setup({ goal: goalWith({ deadline: new Date(deadline) }) });
    const out = await call(handlers.preview, { goalId: GOAL_ID });
    assert.equal(out.status, 400);
    assert.equal(state.generateCalls, 0);
  }
});

test("bad id 400, unknown goal 404, database failure 500", async () => {
  const { handlers } = setup();
  assert.equal((await call(handlers.preview, { goalId: "nope" })).status, 400);
  assert.equal((await call(handlers.preview, {})).status, 400);
  assert.equal((await call(handlers.preview, { goalId: "b".repeat(24) })).status, 404);
  const broken = setup({ goalError: true });
  assert.equal((await call(broken.handlers.preview, { goalId: GOAL_ID })).status, 500);
});

test("model failure and empty answer give 502", async () => {
  let ctx = setup({ generate: async () => { throw new Error("quota"); } });
  assert.equal((await call(ctx.handlers.preview, { goalId: GOAL_ID })).status, 502);
  ctx = setup({ generate: async () => "   " });
  assert.equal((await call(ctx.handlers.preview, { goalId: GOAL_ID })).status, 502);
  assert.equal(ctx.created.length, 0);
});

test("confirm saves one ai plan for the goal", async () => {
  const { handlers, created } = setup();
  const preview = await call(handlers.preview, { goalId: GOAL_ID });
  const out = await call(handlers.confirm, {
    goalId: GOAL_ID,
    goalVersion: preview.body.goalVersion,
    generatedPlan: "Day 1: Hooks (edited by student)",
  });
  assert.equal(out.status, 201);
  assert.equal(created.length, 1);
  assert.equal(created[0].source, "ai");
  assert.equal(created[0].goalId, GOAL_ID);
  assert.equal(created[0].owner, "owner1");
  assert.match(created[0].generatedPlan, /edited by student/);
});

test("confirm after the goal was edited gives 409 and saves nothing", async () => {
  const { handlers, created, state } = setup();
  const preview = await call(handlers.preview, { goalId: GOAL_ID });
  state.goal.updatedAt = new Date("2026-12-10T12:00:00Z");
  const out = await call(handlers.confirm, {
    goalId: GOAL_ID,
    goalVersion: preview.body.goalVersion,
    generatedPlan: "Day 1",
  });
  assert.equal(out.status, 409);
  assert.equal(created.length, 0);
});

test("confirm validation", async () => {
  const { handlers, created } = setup();
  const version = "2026-12-09T10:00:00.000Z";
  const bad = [
    { goalId: GOAL_ID, goalVersion: version, generatedPlan: "  " },
    { goalId: GOAL_ID, goalVersion: version, generatedPlan: "x".repeat(50001) },
    { goalId: GOAL_ID, generatedPlan: "Day 1" },
    { goalId: GOAL_ID, goalVersion: "not a date", generatedPlan: "Day 1" },
    { goalId: "short", goalVersion: version, generatedPlan: "Day 1" },
  ];
  for (const body of bad) assert.equal((await call(handlers.confirm, body)).status, 400);
  assert.equal((await call(handlers.confirm, { goalId: "c".repeat(24), goalVersion: version, generatedPlan: "Day 1" })).status, 404);
  assert.equal(created.length, 0);
});

test("confirm revalidates the date", async () => {
  const { handlers, created } = setup({ goal: goalWith({ deadline: new Date("2026-12-01T00:00:00Z") }) });
  const out = await call(handlers.confirm, {
    goalId: GOAL_ID,
    goalVersion: "2026-12-09T10:00:00.000Z",
    generatedPlan: "Day 1",
  });
  assert.equal(out.status, 400);
  assert.equal(created.length, 0);
});
