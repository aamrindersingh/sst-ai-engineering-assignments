import { checkWindow, inclusiveDays } from "../services/planDays.js";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const MAX_PLAN_TEXT = 50000;

export function createPlanPreview({ Goal, Plan, generate, now = () => new Date() }) {
  async function findGoal(req, res, goalId) {
    if (typeof goalId !== "string" || !OBJECT_ID.test(goalId)) {
      res.status(400).json({ error: "A valid goal ID is required" });
      return null;
    }
    let goal;
    try {
      goal = await Goal.findOne({ _id: goalId, owner: req.owner });
    } catch {
      res.status(500).json({ error: "Database error" });
      return null;
    }
    if (!goal) {
      res.status(404).json({ error: "Study goal not found" });
      return null;
    }
    return goal;
  }

  async function preview(req, res) {
    const goal = await findGoal(req, res, req.body?.goalId);
    if (!goal) return;

    const days = inclusiveDays(goal.deadline, now());
    const problem = checkWindow(days);
    if (problem) return res.status(400).json({ error: problem });

    let generatedPlan;
    try {
      generatedPlan = (await generate(goal, days))?.trim();
    } catch {
      return res.status(502).json({ error: "The AI service failed to create a plan" });
    }
    if (!generatedPlan) return res.status(502).json({ error: "The AI service returned an empty plan" });

    res.json({
      goalId: String(goal._id),
      days,
      availableHours: days * goal.hoursPerDay,
      goalVersion: new Date(goal.updatedAt).toISOString(),
      generatedPlan,
    });
  }

  async function confirm(req, res) {
    const { goalId, goalVersion, generatedPlan } = req.body ?? {};
    if (typeof goalVersion !== "string" || Number.isNaN(Date.parse(goalVersion))) {
      return res.status(400).json({ error: "goalVersion from the preview is required" });
    }
    if (typeof generatedPlan !== "string" || generatedPlan.trim().length === 0) {
      return res.status(400).json({ error: "generatedPlan must not be blank" });
    }
    if (generatedPlan.length > MAX_PLAN_TEXT) {
      return res.status(400).json({ error: `generatedPlan must be at most ${MAX_PLAN_TEXT} characters` });
    }

    const goal = await findGoal(req, res, goalId);
    if (!goal) return;

    const problem = checkWindow(inclusiveDays(goal.deadline, now()));
    if (problem) return res.status(400).json({ error: problem });

    if (new Date(goal.updatedAt).toISOString() !== new Date(goalVersion).toISOString()) {
      return res.status(409).json({ error: "The goal changed after this preview. Request a new preview." });
    }

    try {
      const saved = await Plan.create({
        owner: req.owner,
        goalId: goal._id,
        title: `${goal.subject} study plan`.slice(0, 120),
        generatedPlan: generatedPlan.trim(),
        source: "ai",
      });
      res.status(201).json(saved);
    } catch {
      res.status(500).json({ error: "Database error" });
    }
  }

  return { preview, confirm };
}
