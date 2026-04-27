import type { Request, Response, NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { eq, asc } from "drizzle-orm";
import { db, usersTable, type User } from "@workspace/db";

declare global {
  namespace Express {
    interface Request {
      appUser?: User;
    }
  }
}

async function syncUserFromClerk(clerkId: string): Promise<User | null> {
  // Already in our DB?
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, clerkId));
  if (existing) {
    return existing;
  }

  // Pull profile from Clerk
  let email = "";
  let name = "";
  try {
    const cu = await clerkClient.users.getUser(clerkId);
    email =
      cu.primaryEmailAddress?.emailAddress ??
      cu.emailAddresses[0]?.emailAddress ??
      `${clerkId}@example.com`;
    name =
      [cu.firstName, cu.lastName].filter(Boolean).join(" ").trim() ||
      cu.username ||
      email.split("@")[0];
  } catch {
    email = `${clerkId}@example.com`;
    name = "User";
  }

  // First user becomes admin
  const [{ count } = { count: 0 }] = await db
    .select({ count: usersTable.id })
    .from(usersTable)
    .orderBy(asc(usersTable.id))
    .limit(1)
    .then((rows) => [{ count: rows.length }]);

  const role = count === 0 ? "admin" : "user";

  const [created] = await db
    .insert(usersTable)
    .values({ clerkId, email, name, role })
    .onConflictDoNothing()
    .returning();

  if (created) return created;

  const [refetched] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, clerkId));
  return refetched ?? null;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const auth = getAuth(req);
  const clerkId = auth?.userId;
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const user = await syncUserFromClerk(clerkId);
  if (!user) {
    res.status(401).json({ error: "Unable to resolve user" });
    return;
  }
  req.appUser = user;
  next();
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.appUser) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (req.appUser.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
}
