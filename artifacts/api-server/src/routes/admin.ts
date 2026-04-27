import { Router, type IRouter } from "express";
import { eq, sql, desc } from "drizzle-orm";
import { db, historyTable, usersTable } from "@workspace/db";
import {
  GetAdminOverviewResponse,
  ListAdminUsersResponse,
  GetAdminKeywordsResponse,
  GetAdminTrendResponse,
  DeleteAdminUserParams,
  UpdateAdminUserRoleParams,
  UpdateAdminUserRoleBody,
  UpdateAdminUserRoleResponse,
  GetAdminModelMetricsResponse,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../lib/auth";
import { getModelMetrics } from "../lib/ml-model";

const router: IRouter = Router();

router.get(
  "/admin/overview",
  requireAuth,
  requireAdmin,
  async (_req, res): Promise<void> => {
    const [userStats] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(usersTable);

    const [stats] = await db
      .select({
        total: sql<number>`count(*)::int`,
        fake: sql<number>`sum(case when ${historyTable.verdict} = 'fake' then 1 else 0 end)::int`,
        safe: sql<number>`sum(case when ${historyTable.verdict} = 'safe' then 1 else 0 end)::int`,
      })
      .from(historyTable);

    const trendRows = await db
      .select({
        date: sql<string>`to_char(date_trunc('day', ${historyTable.createdAt}), 'YYYY-MM-DD')`,
        fake: sql<number>`sum(case when ${historyTable.verdict} = 'fake' then 1 else 0 end)::int`,
        safe: sql<number>`sum(case when ${historyTable.verdict} = 'safe' then 1 else 0 end)::int`,
      })
      .from(historyTable)
      .groupBy(sql`date_trunc('day', ${historyTable.createdAt})`)
      .orderBy(sql`date_trunc('day', ${historyTable.createdAt})`);

    const keywordRows = await db
      .select({
        kw: sql<string>`(jsonb_array_elements(${historyTable.keywords}) ->> 'keyword')`,
      })
      .from(historyTable);

    const counts = new Map<string, number>();
    for (const r of keywordRows) {
      if (!r.kw) continue;
      counts.set(r.kw, (counts.get(r.kw) ?? 0) + 1);
    }
    const topKeywords = Array.from(counts.entries())
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    res.json(
      GetAdminOverviewResponse.parse({
        totalUsers: Number(userStats?.total ?? 0),
        totalAnalyses: Number(stats?.total ?? 0),
        fakeCount: Number(stats?.fake ?? 0),
        safeCount: Number(stats?.safe ?? 0),
        trend: trendRows.map((r) => ({
          date: r.date,
          fake: Number(r.fake),
          safe: Number(r.safe),
        })),
        topKeywords,
      }),
    );
  },
);

router.get(
  "/admin/users",
  requireAuth,
  requireAdmin,
  async (_req, res): Promise<void> => {
    const rows = await db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        email: usersTable.email,
        role: usersTable.role,
        createdAt: usersTable.createdAt,
        analysesCount: sql<number>`(select count(*)::int from ${historyTable} where ${historyTable.userId} = ${usersTable.id})`,
      })
      .from(usersTable)
      .orderBy(desc(usersTable.createdAt));

    res.json(
      ListAdminUsersResponse.parse(
        rows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email,
          role: r.role,
          analysesCount: Number(r.analysesCount),
          createdAt: r.createdAt.toISOString(),
        })),
      ),
    );
  },
);

router.delete(
  "/admin/users/:id",
  requireAuth,
  requireAdmin,
  async (req, res): Promise<void> => {
    const params = DeleteAdminUserParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    if (params.data.id === req.appUser!.id) {
      res.status(400).json({ error: "Cannot delete your own account" });
      return;
    }
    await db
      .delete(historyTable)
      .where(eq(historyTable.userId, params.data.id));
    const [deleted] = await db
      .delete(usersTable)
      .where(eq(usersTable.id, params.data.id))
      .returning();
    if (!deleted) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.sendStatus(204);
  },
);

router.patch(
  "/admin/users/:id/role",
  requireAuth,
  requireAdmin,
  async (req, res): Promise<void> => {
    const params = UpdateAdminUserRoleParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const body = UpdateAdminUserRoleBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }
    if (params.data.id === req.appUser!.id) {
      res.status(400).json({ error: "Cannot change your own role" });
      return;
    }
    const [updated] = await db
      .update(usersTable)
      .set({ role: body.data.role })
      .where(eq(usersTable.id, params.data.id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const [{ analysesCount }] = await db
      .select({
        analysesCount: sql<number>`count(*)::int`,
      })
      .from(historyTable)
      .where(eq(historyTable.userId, updated.id));
    res.json(
      UpdateAdminUserRoleResponse.parse({
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        analysesCount: Number(analysesCount ?? 0),
        createdAt: updated.createdAt.toISOString(),
      }),
    );
  },
);

router.get(
  "/admin/keywords",
  requireAuth,
  requireAdmin,
  async (_req, res): Promise<void> => {
    const keywordRows = await db
      .select({
        kw: sql<string>`(jsonb_array_elements(${historyTable.keywords}) ->> 'keyword')`,
      })
      .from(historyTable);

    const counts = new Map<string, number>();
    for (const r of keywordRows) {
      if (!r.kw) continue;
      counts.set(r.kw, (counts.get(r.kw) ?? 0) + 1);
    }
    const top = Array.from(counts.entries())
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    res.json(GetAdminKeywordsResponse.parse(top));
  },
);

router.get(
  "/admin/trend",
  requireAuth,
  requireAdmin,
  async (_req, res): Promise<void> => {
    const trendRows = await db
      .select({
        date: sql<string>`to_char(date_trunc('day', ${historyTable.createdAt}), 'YYYY-MM-DD')`,
        fake: sql<number>`sum(case when ${historyTable.verdict} = 'fake' then 1 else 0 end)::int`,
        safe: sql<number>`sum(case when ${historyTable.verdict} = 'safe' then 1 else 0 end)::int`,
      })
      .from(historyTable)
      .groupBy(sql`date_trunc('day', ${historyTable.createdAt})`)
      .orderBy(sql`date_trunc('day', ${historyTable.createdAt})`);
    res.json(
      GetAdminTrendResponse.parse(
        trendRows.map((r) => ({
          date: r.date,
          fake: Number(r.fake),
          safe: Number(r.safe),
        })),
      ),
    );
  },
);

router.get(
  "/admin/model-metrics",
  requireAuth,
  requireAdmin,
  async (_req, res): Promise<void> => {
    const metrics = getModelMetrics();
    res.json(GetAdminModelMetricsResponse.parse(metrics));
  },
);

export default router;
