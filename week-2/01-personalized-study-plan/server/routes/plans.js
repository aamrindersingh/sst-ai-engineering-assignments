import {Router} from "express";
import {listPlans,getPlan,createPlan,updatePlan,deletePlan} from "../controllers/plans.js";
import {generatePlan} from "../controllers/ai.js";
import {planPreview} from "../controllers/planPreviewRoutes.js";
const router=Router();
router.post("/generate",generatePlan);
router.post("/preview",planPreview.preview);
router.post("/confirm",planPreview.confirm);
router.route("/").get(listPlans).post(createPlan);
router.route("/:id").get(getPlan)
.patch(updatePlan)
.delete(deletePlan);
export default router;
