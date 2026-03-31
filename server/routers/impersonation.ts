import { z } from "zod";
import { router, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  impersonationLogs,
  users,
  customRoles,
  userCustomRoles,
} from "../../drizzle/schema";
import { eq, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const impersonationRouter = router({
  // Start an impersonation session — logs it and returns the target's effective role info
  start: adminProcedure
    .input(
      z.object({
        // Impersonate a specific user
        targetUserId: z.number().optional(),
        // OR impersonate by role slug
        targetRole: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!input.targetUserId && !input.targetRole) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Provide either targetUserId or targetRole",
        });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Validate target user if provided
      let targetUser: {
        id: number;
        name: string | null;
        email: string | null;
        role: string;
        avatarUrl: string | null;
      } | null = null;
      if (input.targetUserId) {
        const [u] = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            role: users.role,
            avatarUrl: users.avatarUrl,
          })
          .from(users)
          .where(eq(users.id, input.targetUserId));
        if (!u)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Target user not found",
          });
        targetUser = u;
      }

      // Validate target role if provided
      let targetRoleData: {
        id: number;
        name: string;
        slug: string;
        dataScope: string;
        moduleAccess: string | null;
      } | null = null;
      if (input.targetRole) {
        const [r] = await db
          .select({
            id: customRoles.id,
            name: customRoles.name,
            slug: customRoles.slug,
            dataScope: customRoles.dataScope,
            moduleAccess: customRoles.moduleAccess,
          })
          .from(customRoles)
          .where(eq(customRoles.slug, input.targetRole));
        if (!r)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Target role not found",
          });
        targetRoleData = r;
      }

      // Get IP address from request
      const ipAddress =
        (ctx.req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
        (ctx.req as any).ip ||
        "unknown";

      // Log the impersonation
      const [logResult] = await db.insert(impersonationLogs).values({
        adminId: ctx.user.id,
        targetUserId: input.targetUserId ?? null,
        targetRole: input.targetRole ?? null,
        ipAddress,
      });

      const logId = (logResult as any).insertId;

      // If impersonating a user, get their custom role too
      let effectiveCustomRole: typeof targetRoleData | null = targetRoleData;
      if (targetUser && !effectiveCustomRole) {
        const [ucr] = await db
          .select({
            id: customRoles.id,
            name: customRoles.name,
            slug: customRoles.slug,
            dataScope: customRoles.dataScope,
            moduleAccess: customRoles.moduleAccess,
          })
          .from(userCustomRoles)
          .innerJoin(
            customRoles,
            eq(userCustomRoles.customRoleId, customRoles.id)
          )
          .where(eq(userCustomRoles.userId, targetUser.id))
          .limit(1);
        effectiveCustomRole = ucr ?? null;
      }

      return {
        logId,
        targetUser,
        targetRoleData: effectiveCustomRole,
        startedAt: new Date(),
      };
    }),

  // End an impersonation session — records the end time
  end: adminProcedure
    .input(z.object({ logId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db
        .update(impersonationLogs)
        .set({ endedAt: new Date() })
        .where(eq(impersonationLogs.id, input.logId));

      return { success: true };
    }),

  // Get impersonation logs (admin only)
  getLogs: adminProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const logs = await db
        .select({
          id: impersonationLogs.id,
          adminId: impersonationLogs.adminId,
          targetUserId: impersonationLogs.targetUserId,
          targetRole: impersonationLogs.targetRole,
          startedAt: impersonationLogs.startedAt,
          endedAt: impersonationLogs.endedAt,
          ipAddress: impersonationLogs.ipAddress,
          adminName: users.name,
          adminEmail: users.email,
        })
        .from(impersonationLogs)
        .innerJoin(users, eq(impersonationLogs.adminId, users.id))
        .orderBy(desc(impersonationLogs.startedAt))
        .limit(input.limit);

      return logs;
    }),
});
