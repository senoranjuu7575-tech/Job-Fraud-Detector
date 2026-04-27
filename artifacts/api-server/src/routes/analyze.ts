import { Router, type IRouter } from "express";
import { AnalyzeJobBody, AnalyzeJobResponse } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { analyzeJobText } from "../lib/analyzer";

const router: IRouter = Router();

router.post("/analyze", requireAuth, async (req, res): Promise<void> => {
  const parsed = AnalyzeJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const result = analyzeJobText(parsed.data.text);
  res.json(AnalyzeJobResponse.parse(result));
});

export default router;
