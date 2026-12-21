import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { createPlanPreview } from "./planPreview.js";

export const planPreview = createPlanPreview({
  Goal: StudyGoal,
  Plan: StudyPlan,
  generate: async (goal, days) => {
    const { generateStudyPlan } = await import("../services/planner.service.js");
    return generateStudyPlan(goal, days);
  },
});
