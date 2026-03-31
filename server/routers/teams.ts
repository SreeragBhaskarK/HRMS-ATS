import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { teams, teamMembers, users } from "../../drizzle/schema";
import { eq, inArray, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const teamsRouter = router({
  // List all teams (admin sees all; others see their own teams)
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    if (ctx.user.role === "admin") {
      const allTeams = await db.select().from(teams).orderBy(teams.name);

      // Attach member counts
      const allMembers = await db.select().from(teamMembers);
      const countMap = new Map<number, number>();
      for (const m of allMembers) {
        countMap.set(m.teamId, (countMap.get(m.teamId) ?? 0) + 1);
      }

      return allTeams.map(t => ({
        ...t,
        memberCount: countMap.get(t.id) ?? 0,
      }));
    }

    // Non-admin: return only teams they belong to
    const myMemberships = await db
      .select({ teamId: teamMembers.teamId })
      .from(teamMembers)
      .where(eq(teamMembers.userId, ctx.user.id));

    if (myMemberships.length === 0) return [];

    const teamIds = myMemberships.map(m => m.teamId);
    const myTeams = await db
      .select()
      .from(teams)
      .where(inArray(teams.id, teamIds))
      .orderBy(teams.name);

    return myTeams.map(t => ({ ...t, memberCount: 0 }));
  }),

  // Get a single team with its members
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [team] = await db
        .select()
        .from(teams)
        .where(eq(teams.id, input.id));
      if (!team) throw new TRPCError({ code: "NOT_FOUND" });

      // Check access
      if (ctx.user.role !== "admin") {
        const [membership] = await db
          .select()
          .from(teamMembers)
          .where(eq(teamMembers.teamId, input.id))
          .limit(1);
        if (!membership) throw new TRPCError({ code: "FORBIDDEN" });
      }

      const members = await db
        .select({
          id: teamMembers.id,
          userId: teamMembers.userId,
          memberRole: teamMembers.memberRole,
          joinedAt: teamMembers.joinedAt,
          userName: users.name,
          userEmail: users.email,
          userAvatarUrl: users.avatarUrl,
          userRole: users.role,
        })
        .from(teamMembers)
        .innerJoin(users, eq(teamMembers.userId, users.id))
        .where(eq(teamMembers.teamId, input.id))
        .orderBy(teamMembers.memberRole, users.name);

      return { ...team, members };
    }),

  // Create a team (admin only)
  create: adminProcedure
    .input(
      z.object({
        name: z.string().min(1).max(128),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [result] = await db.insert(teams).values({
        name: input.name,
        description: input.description,
        createdBy: ctx.user.id,
      });
      return { id: (result as any).insertId, success: true };
    }),

  // Update a team (admin only)
  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).max(128).optional(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [team] = await db
        .select({ id: teams.id })
        .from(teams)
        .where(eq(teams.id, input.id));
      if (!team) throw new TRPCError({ code: "NOT_FOUND" });

      const updateData: Record<string, unknown> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined)
        updateData.description = input.description;

      if (Object.keys(updateData).length > 0) {
        await db.update(teams).set(updateData).where(eq(teams.id, input.id));
      }
      return { success: true };
    }),

  // Delete a team (admin only)
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [team] = await db
        .select({ id: teams.id })
        .from(teams)
        .where(eq(teams.id, input.id));
      if (!team) throw new TRPCError({ code: "NOT_FOUND" });

      await db.delete(teams).where(eq(teams.id, input.id));
      return { success: true };
    }),

  // Add a member to a team (admin only)
  addMember: adminProcedure
    .input(
      z.object({
        teamId: z.number(),
        userId: z.number(),
        memberRole: z.enum(["member", "lead"]).default("member"),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check if already a member
      const [existing] = await db
        .select({ id: teamMembers.id })
        .from(teamMembers)
        .where(eq(teamMembers.teamId, input.teamId))
        .limit(1);

      // Use upsert-like: delete then insert
      await db.delete(teamMembers).where(eq(teamMembers.userId, input.userId));

      await db.insert(teamMembers).values({
        teamId: input.teamId,
        userId: input.userId,
        memberRole: input.memberRole,
      });
      return { success: true };
    }),

  // Remove a member from a team (admin only)
  removeMember: adminProcedure
    .input(
      z.object({
        teamId: z.number(),
        userId: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.delete(teamMembers).where(eq(teamMembers.userId, input.userId));

      return { success: true };
    }),

  // Set team lead (admin only)
  setTeamLead: adminProcedure
    .input(
      z.object({
        teamId: z.number(),
        userId: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Demote existing leads in this team
      await db
        .update(teamMembers)
        .set({ memberRole: "member" })
        .where(eq(teamMembers.teamId, input.teamId));

      // Promote the target user
      await db
        .update(teamMembers)
        .set({ memberRole: "lead" })
        .where(eq(teamMembers.userId, input.userId));

      return { success: true };
    }),

  // Get teams for a specific user
  getUserTeams: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ ctx, input }) => {
      // Only admin or the user themselves can query
      if (ctx.user.role !== "admin" && ctx.user.id !== input.userId) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const memberships = await db
        .select({
          teamId: teamMembers.teamId,
          memberRole: teamMembers.memberRole,
          teamName: teams.name,
        })
        .from(teamMembers)
        .innerJoin(teams, eq(teamMembers.teamId, teams.id))
        .where(eq(teamMembers.userId, input.userId));

      return memberships;
    }),

  // Assign a manager to a user (admin only)
  assignManager: adminProcedure
    .input(
      z.object({
        userId: z.number(),
        managerId: z.number().nullable(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Verify user exists
      const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, input.userId));
      if (!user)
        throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });

      // If managerId is provided, verify manager exists and has manager role
      if (input.managerId) {
        const [manager] = await db
          .select({ id: users.id, role: users.role })
          .from(users)
          .where(eq(users.id, input.managerId));
        if (!manager)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Manager not found",
          });
        if (manager.role !== "manager" && manager.role !== "admin") {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "User must have manager role",
          });
        }
      }

      await db
        .update(users)
        .set({ managerId: input.managerId })
        .where(eq(users.id, input.userId));
      return { success: true };
    }),

  // Get team members for a manager (direct reports only)
  getManagerTeam: protectedProcedure
    .input(z.object({ managerId: z.number().optional() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const targetManagerId = input.managerId || ctx.user.id;

      // Only admin, the manager themselves, or their direct reports can query
      if (ctx.user.role !== "admin" && ctx.user.id !== targetManagerId) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // Get all direct reports (team leads and agents)
      const directReports = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          managerId: users.managerId,
          avatarUrl: users.avatarUrl,
        })
        .from(users)
        .where(eq(users.managerId, targetManagerId))
        .orderBy(users.name);

      return directReports;
    }),

  // Get all subordinates for a manager (recursive: team leads + their agents)
  getManagerHierarchy: protectedProcedure
    .input(z.object({ managerId: z.number().optional() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const targetManagerId = input.managerId || ctx.user.id;

      // Only admin or the manager themselves can query
      if (ctx.user.role !== "admin" && ctx.user.id !== targetManagerId) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // Get direct reports
      const directReports = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          managerId: users.managerId,
          avatarUrl: users.avatarUrl,
        })
        .from(users)
        .where(eq(users.managerId, targetManagerId))
        .orderBy(users.name);

      // For each team lead, get their agents
      const hierarchy = await Promise.all(
        directReports.map(async report => {
          if (report.role === "team_lead") {
            const agents = await db
              .select({
                id: users.id,
                name: users.name,
                email: users.email,
                role: users.role,
                managerId: users.managerId,
                avatarUrl: users.avatarUrl,
              })
              .from(users)
              .where(eq(users.managerId, report.id))
              .orderBy(users.name);
            return { ...report, subordinates: agents };
          }
          return { ...report, subordinates: [] };
        })
      );

      return hierarchy;
    }),

  // Get available managers for assignment (admin only)
  getAvailableManagers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const managers = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(eq(users.role, "manager"))
      .orderBy(users.name);

    return managers;
  }),

  // Get available team leads for assignment (admin only)
  getAvailableTeamLeads: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const teamLeads = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        managerId: users.managerId,
      })
      .from(users)
      .where(eq(users.role, "team_lead"))
      .orderBy(users.name);

    return teamLeads;
  }),
  bulkAssignTeamMembers: adminProcedure
    .input(
      z.object({
        assignments: z.array(
          z.object({
            email: z.string().email(),
            name: z.string().optional(),
            role: z.enum(["manager", "team_lead", "agent"]),
            managerEmail: z.string().email().optional(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database connection failed",
        });

      const results = {
        success: 0,
        failed: 0,
        errors: [] as { email: string; error: string }[],
      };

      // Get all users for lookup
      const allUsers = await db.select().from(users);
      const usersByEmail = new Map(allUsers.map(u => [u.email, u]));

      // Process each assignment
      for (const assignment of input.assignments) {
        try {
          const targetUser = usersByEmail.get(assignment.email);
          if (!targetUser) {
            results.failed++;
            results.errors.push({
              email: assignment.email,
              error: "User not found",
            });
            continue;
          }

          // Find manager if specified
          let managerId: number | null = null;
          if (assignment.managerEmail) {
            const manager = usersByEmail.get(assignment.managerEmail);
            if (!manager) {
              results.failed++;
              results.errors.push({
                email: assignment.email,
                error: `Manager not found: ${assignment.managerEmail}`,
              });
              continue;
            }
            managerId = manager.id;
          }

          // Update user with new role and manager
          await db
            .update(users)
            .set({
              role: assignment.role as any,
              managerId: managerId,
            })
            .where(eq(users.id, targetUser.id));

          results.success++;
        } catch (error) {
          results.failed++;
          results.errors.push({
            email: assignment.email,
            error: (error as Error).message,
          });
        }
      }

      return results;
    }),
});
