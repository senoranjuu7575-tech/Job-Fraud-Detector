import {
  pgTable,
  text,
  serial,
  integer,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export type KeywordHit = { keyword: string; weight: number };

export const historyTable = pgTable("history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  text: text("text").notNull(),
  verdict: text("verdict").notNull(),
  confidence: integer("confidence").notNull(),
  riskLevel: text("risk_level").notNull(),
  reasons: jsonb("reasons").$type<string[]>().notNull(),
  keywords: jsonb("keywords").$type<KeywordHit[]>().notNull(),
  explanation: text("explanation").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type HistoryRow = typeof historyTable.$inferSelect;
export type InsertHistory = typeof historyTable.$inferInsert;
