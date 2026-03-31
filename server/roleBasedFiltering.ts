import { SQL, and, eq, inArray, or } from "drizzle-orm";
import { users, leads } from "../drizzle/schema";

/**
 * Role-based filtering helpers for data access control
 * Ensures users only see data they have permission to access based on their role
 */

export interface UserContext {
  id: number;
  role: string;
  managerId?: number | null;
}

/**
 * Get user IDs that a user can access based on their role
 * - admin: can see all users
 * - manager: can see all direct reports and their subordinates
 * - team_lead: can see only their direct reports (agents)
 * - agent: can see only themselves
 * - other roles: can see only themselves
 */
export function getUserAccessFilter(
  ctx: UserContext,
  userIdColumn: any
): SQL | null {
  if (ctx.role === "admin") {
    // Admin can see all users
    return null;
  }

  if (ctx.role === "manager") {
    // Manager can see themselves + all direct reports (team leads and agents)
    // This will be handled by the query that fetches all subordinates
    return eq(userIdColumn, ctx.id); // Placeholder - actual implementation in getAccessibleUserIds
  }

  if (ctx.role === "team_lead") {
    // Team lead can see themselves + their direct reports (agents)
    return eq(userIdColumn, ctx.id); // Placeholder - actual implementation in getAccessibleUserIds
  }

  // Default: users can only see themselves
  return eq(userIdColumn, ctx.id);
}

/**
 * Get list of user IDs that the current user can access
 * Used for filtering queries
 */
export async function getAccessibleUserIds(
  ctx: UserContext,
  db: any
): Promise<number[]> {
  const accessibleIds: number[] = [ctx.id];

  if (ctx.role === "admin") {
    // Admin can access all users - return empty array to skip filtering
    return [];
  }

  if (ctx.role === "manager") {
    // Manager can access all direct reports (team leads + agents) and their subordinates
    const directReports = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.managerId, ctx.id));

    for (const report of directReports) {
      accessibleIds.push(report.id);

      // If direct report is a team lead, also get their agents
      if (report.role === "team_lead") {
        const agents = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.managerId, report.id));

        for (const agent of agents) {
          accessibleIds.push(agent.id);
        }
      }
    }
  } else if (ctx.role === "team_lead") {
    // Team lead can access only their direct reports (agents)
    const agents = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.managerId, ctx.id));

    for (const agent of agents) {
      accessibleIds.push(agent.id);
    }
  }

  return accessibleIds;
}

/**
 * Build a filter condition for leads based on user role
 * - admin: can see all leads
 * - manager: can see leads assigned to themselves or their team
 * - team_lead: can see leads assigned to themselves or their agents
 * - agent: can see only leads assigned to themselves
 */
export async function getLeadAccessFilter(
  ctx: UserContext,
  db: any,
  assignedToColumn: any
): Promise<SQL | null> {
  if (ctx.role === "admin") {
    // Admin can see all leads
    return null;
  }

  const accessibleUserIds = await getAccessibleUserIds(ctx, db);

  if (accessibleUserIds.length === 0) {
    // Should not happen, but default to showing nothing
    return eq(assignedToColumn, -1);
  }

  return inArray(assignedToColumn, accessibleUserIds);
}

/**
 * Check if a user can access another user's data
 */
export async function canAccessUser(
  ctx: UserContext,
  targetUserId: number,
  db: any
): Promise<boolean> {
  if (ctx.role === "admin") {
    return true;
  }

  if (ctx.id === targetUserId) {
    return true;
  }

  const accessibleUserIds = await getAccessibleUserIds(ctx, db);
  return accessibleUserIds.includes(targetUserId);
}

/**
 * Check if a user can access a lead
 */
export async function canAccessLead(
  ctx: UserContext,
  leadAssignedToId: number,
  db: any
): Promise<boolean> {
  if (ctx.role === "admin") {
    return true;
  }

  const accessibleUserIds = await getAccessibleUserIds(ctx, db);
  return accessibleUserIds.includes(leadAssignedToId);
}
