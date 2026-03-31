/**
 * Data Visibility Helper
 *
 * Resolves the set of lead IDs (or a "global" flag) that a given user can see,
 * based on their custom role's dataScope:
 *
 *   own    → only leads assigned to this user
 *   team   → leads assigned to any member of the user's teams
 *   global → all leads (no filter)
 *
 * Admin users always get global access regardless of custom role.
 */

import { getDb } from "./db";
import {
  userCustomRoles,
  customRoles,
  teamMembers,
  leads,
} from "../drizzle/schema";
import { eq, inArray } from "drizzle-orm";

export type VisibilityScope = "own" | "team" | "global";

export interface ResolvedVisibility {
  scope: VisibilityScope;
  /** Populated only when scope === "team"; contains all visible user IDs */
  teamMemberIds?: number[];
  /** The custom role slug, if any */
  customRoleSlug?: string;
  /** The full module access map from the custom role */
  moduleAccess?: Record<
    string,
    { view: boolean; create: boolean; edit: boolean; delete: boolean }
  >;
}

/**
 * Resolve the visibility scope for a user.
 * Falls back to "own" if no custom role is assigned.
 */
export async function resolveVisibility(
  userId: number,
  systemRole: string
): Promise<ResolvedVisibility> {
  // Admins always have global access
  if (systemRole === "admin") {
    return { scope: "global" };
  }

  const db = await getDb();
  if (!db) return { scope: "own" };

  // Look up the user's custom role
  const [ucr] = await db
    .select({
      dataScope: customRoles.dataScope,
      slug: customRoles.slug,
      moduleAccess: customRoles.moduleAccess,
    })
    .from(userCustomRoles)
    .innerJoin(customRoles, eq(userCustomRoles.customRoleId, customRoles.id))
    .where(eq(userCustomRoles.userId, userId))
    .limit(1);

  if (!ucr) {
    return { scope: "own" };
  }

  let parsedModuleAccess: ResolvedVisibility["moduleAccess"] = {};
  try {
    parsedModuleAccess = JSON.parse(ucr.moduleAccess || "{}");
  } catch {}

  const scope = (ucr.dataScope as VisibilityScope) || "own";

  if (scope === "global") {
    return {
      scope: "global",
      customRoleSlug: ucr.slug,
      moduleAccess: parsedModuleAccess,
    };
  }

  if (scope === "team") {
    // Find all teams this user belongs to
    const myTeams = await db
      .select({ teamId: teamMembers.teamId })
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId));

    if (myTeams.length === 0) {
      // No teams → fall back to own
      return {
        scope: "own",
        customRoleSlug: ucr.slug,
        moduleAccess: parsedModuleAccess,
      };
    }

    const teamIds = myTeams.map(t => t.teamId);

    // Find all users in those teams
    const members = await db
      .select({ userId: teamMembers.userId })
      .from(teamMembers)
      .where(inArray(teamMembers.teamId, teamIds));

    const teamMemberIds = Array.from(new Set(members.map(m => m.userId)));

    return {
      scope: "team",
      teamMemberIds,
      customRoleSlug: ucr.slug,
      moduleAccess: parsedModuleAccess,
    };
  }

  // scope === "own"
  return {
    scope: "own",
    customRoleSlug: ucr.slug,
    moduleAccess: parsedModuleAccess,
  };
}

/**
 * Build a Drizzle WHERE condition for leads based on visibility.
 * Returns null if global (no filter needed).
 */
export function buildLeadVisibilityFilter(
  visibility: ResolvedVisibility,
  userId: number
) {
  if (visibility.scope === "global") return null;

  if (
    visibility.scope === "team" &&
    visibility.teamMemberIds &&
    visibility.teamMemberIds.length > 0
  ) {
    return inArray(leads.assignedToId, visibility.teamMemberIds);
  }

  // own
  return eq(leads.assignedToId, userId);
}
