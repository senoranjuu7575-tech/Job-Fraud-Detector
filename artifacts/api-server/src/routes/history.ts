import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, historyTable } from "@workspace/db";
import {
  ListHistoryResponse,
  ListHistoryResponseItem,
  SaveHistoryBody,
  DeleteHistoryItemParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/history", requireAuth, async (req, res): Promise<void> => {
  const userId = req.appUser!.id;
  const rows = await db
    .select()
    .from(historyTable)
    .where(eq(historyTable.userId, userId))
    .orderBy(desc(historyTable.createdAt));
  res.json(
    ListHistoryResponse.parse(
      rows.map((r) => ({
        id: r.id,
        text: r.text,
        verdict: r.verdict,
        confidence: r.confidence,
        riskLevel: r.riskLevel,
        reasons: r.reasons,
        keywords: r.keywords,
        explanation: r.explanation,
        createdAt: r.createdAt.toISOString(),
      })),
    ),
  );
});

router.post("/history", requireAuth, async (req, res): Promise<void> => {
  const parsed = SaveHistoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.appUser!.id;
  const [created] = await db
    .insert(historyTable)
    .values({
      userId,
      text: parsed.data.text,
      verdict: parsed.data.verdict,
      confidence: parsed.data.confidence,
      riskLevel: parsed.data.riskLevel,
      reasons: parsed.data.reasons,
      keywords: parsed.data.keywords,
      explanation: parsed.data.explanation,
    })
    .returning();

  res.status(201).json(
    ListHistoryResponseItem.parse({
      id: created.id,
      text: created.text,
      verdict: created.verdict,
      confidence: created.confidence,
      riskLevel: created.riskLevel,
      reasons: created.reasons,
      keywords: created.keywords,
      explanation: created.explanation,
      createdAt: created.createdAt.toISOString(),
    }),
  );
});

router.delete(
  "/history/:id",
  requireAuth,
  async (req, res): Promise<void> => {
    const params = DeleteHistoryItemParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const userId = req.appUser!.id;
    const [deleted] = await db
      .delete(historyTable)
      .where(
        and(
          eq(historyTable.id, params.data.id),
          eq(historyTable.userId, userId),
        ),
      )
      .returning();
    if (!deleted) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.sendStatus(204);
  },
);

export default router;
