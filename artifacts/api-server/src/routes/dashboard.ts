import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { db, historyTable } from "@workspace/db";
import { GetDashboardResponse, GetInsightsResponse } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { generateAiInsight, generateKeyInsight } from "../lib/analyzer";

const router: IRouter = Router();

router.get("/dashboard", requireAuth, async (req, res): Promise<void> => {
  const userId = req.appUser!.id;

  const [stats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      fake: sql<number>`sum(case when ${historyTable.verdict} = 'fake' then 1 else 0 end)::int`,
      safe: sql<number>`sum(case when ${historyTable.verdict} = 'safe' then 1 else 0 end)::int`,
      avg: sql<number>`coalesce(round(avg(${historyTable.confidence}))::int, 0)`,
    })
    .from(historyTable)
    .where(eq(historyTable.userId, userId));

  const recent = await db
    .select()
    .from(historyTable)
    .where(eq(historyTable.userId, userId))
    .orderBy(desc(historyTable.createdAt))
    .limit(5);

  const total = Number(stats?.total ?? 0);
  const fake = Number(stats?.fake ?? 0);
  const safe = Number(stats?.safe ?? 0);
  const avg = Number(stats?.avg ?? 0);

  res.json(
    GetDashboardResponse.parse({
      totalAnalyses: total,
      fakeCount: fake,
      safeCount: safe,
      averageConfidence: avg,
      recent: recent.map((r) => ({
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
      aiInsight: generateAiInsight({ total, fake, safe }),
    }),
  );
});

router.get("/insights", requireAuth, async (req, res): Promise<void> => {
  const userId = req.appUser!.id;

  const [stats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      fake: sql<number>`sum(case when ${historyTable.verdict} = 'fake' then 1 else 0 end)::int`,
      safe: sql<number>`sum(case when ${historyTable.verdict} = 'safe' then 1 else 0 end)::int`,
      avg: sql<number>`coalesce(round(avg(${historyTable.confidence}))::int, 0)`,
    })
    .from(historyTable)
    .where(eq(historyTable.userId, userId));

  const trendRows = await db
    .select({
      date: sql<string>`to_char(date_trunc('day', ${historyTable.createdAt}), 'YYYY-MM-DD')`,
      fake: sql<number>`sum(case when ${historyTable.verdict} = 'fake' then 1 else 0 end)::int`,
      safe: sql<number>`sum(case when ${historyTable.verdict} = 'safe' then 1 else 0 end)::int`,
    })
    .from(historyTable)
    .where(eq(historyTable.userId, userId))
    .groupBy(sql`date_trunc('day', ${historyTable.createdAt})`)
    .orderBy(sql`date_trunc('day', ${historyTable.createdAt})`);

  const keywordRows = await db
    .select({
      kw: sql<string>`(jsonb_array_elements(${historyTable.keywords}) ->> 'keyword')`,
    })
    .from(historyTable)
    .where(eq(historyTable.userId, userId));

  const counts = new Map<string, number>();
  for (const r of keywordRows) {
    if (!r.kw) continue;
    counts.set(r.kw, (counts.get(r.kw) ?? 0) + 1);
  }
  const topKeywords = Array.from(counts.entries())
    .map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const total = Number(stats?.total ?? 0);
  const fake = Number(stats?.fake ?? 0);
  const safe = Number(stats?.safe ?? 0);
  const avg = Number(stats?.avg ?? 0);

  res.json(
    GetInsightsResponse.parse({
      totalAnalyses: total,
      fakeCount: fake,
      safeCount: safe,
      averageConfidence: avg,
      trend: trendRows.map((r) => ({
        date: r.date,
        fake: Number(r.fake),
        safe: Number(r.safe),
      })),
      topKeywords,
      keyInsight: generateKeyInsight({ total, fake, safe }),
    }),
  );
});

export default router;
