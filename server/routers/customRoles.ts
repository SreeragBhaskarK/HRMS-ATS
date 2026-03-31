import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { customRoles, userCustomRoles, users } from "../../drizzle/schema";
import { eq, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

const moduleAccessSchema = z.record(
  z.string(),
  z.object({
    view: z.boolean().default(false),
    create: z.boolean().default(false),
    edit: z.boolean().default(false),
    delete: z.boolean().default(false),
  })
);

export const customRolesRouter = router({
  // List all custom roles
  list: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    return db
      .select()
      .from(customRoles)
      .orderBy(desc(customRoles.isSystem), customRoles.name);
  }),

  // Get a single custom role
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [role] = await db
        .select()
        .from(customRoles)
        .where(eq(customRoles.id, input.id));
      if (!role) throw new TRPCError({ code: "NOT_FOUND" });
      return role;
    }),

  // Create a custom role (admin only)
  create: adminProcedure
    .input(
      z.object({
        name: z.string().min(1).max(128),
        slug: z
          .string()
          .min(1)
          .max(128)
          .regex(
            /^[a-z0-9-]+$/,
            "Slug must be lowercase letters, numbers, and hyphens"
          ),
        description: z.string().optional(),
        dataScope: z.enum(["own", "team", "global"]).default("own"),
        moduleAccess: moduleAccessSchema.default({}),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check slug uniqueness
      const [existing] = await db
        .select({ id: customRoles.id })
        .from(customRoles)
        .where(eq(customRoles.slug, input.slug));
      if (existing)
        throw new TRPCError({
          code: "CONFLICT",
          message: "A role with this slug already exists",
        });

      const [result] = await db.insert(customRoles).values({
        name: input.name,
        slug: input.slug,
        description: input.description,
        dataScope: input.dataScope,
        moduleAccess: JSON.stringify(input.moduleAccess),
        isSystem: false,
        createdBy: ctx.user.id,
      });
      return { id: (result as any).insertId, success: true };
    }),

  // Update a custom role (admin only)
  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).max(128).optional(),
        description: z.string().optional(),
        dataScope: z.enum(["own", "team", "global"]).optional(),
        moduleAccess: moduleAccessSchema.optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [role] = await db
        .select()
        .from(customRoles)
        .where(eq(customRoles.id, input.id));
      if (!role) throw new TRPCError({ code: "NOT_FOUND" });

      const updateData: Record<string, unknown> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined)
        updateData.description = input.description;
      if (input.dataScope !== undefined) updateData.dataScope = input.dataScope;
      if (input.moduleAccess !== undefined)
        updateData.moduleAccess = JSON.stringify(input.moduleAccess);

      if (Object.keys(updateData).length > 0) {
        await db
          .update(customRoles)
          .set(updateData)
          .where(eq(customRoles.id, input.id));
      }
      return { success: true };
    }),

  // Delete a custom role (admin only, non-system roles only)
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [role] = await db
        .select()
        .from(customRoles)
        .where(eq(customRoles.id, input.id));
      if (!role) throw new TRPCError({ code: "NOT_FOUND" });
      if (role.isSystem)
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "System roles cannot be deleted",
        });

      await db.delete(customRoles).where(eq(customRoles.id, input.id));
      return { success: true };
    }),

  // Assign a custom role to a user (admin only)
  assignToUser: adminProcedure
    .input(
      z.object({
        userId: z.number(),
        customRoleId: z.number().nullable(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Remove existing assignment
      await db
        .delete(userCustomRoles)
        .where(eq(userCustomRoles.userId, input.userId));

      if (input.customRoleId !== null) {
        const [role] = await db
          .select({ id: customRoles.id })
          .from(customRoles)
          .where(eq(customRoles.id, input.customRoleId));
        if (!role)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Custom role not found",
          });

        await db.insert(userCustomRoles).values({
          userId: input.userId,
          customRoleId: input.customRoleId,
          assignedBy: ctx.user.id,
        });
      }
      return { success: true };
    }),

  // Get the custom role assigned to a specific user
  getUserRole: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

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
        .where(eq(userCustomRoles.userId, input.userId))
        .limit(1);

      return ucr ?? null;
    }),

  // List all users with their assigned custom roles
  listUsersWithRoles: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const allUsers = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        avatarUrl: users.avatarUrl,
      })
      .from(users)
      .orderBy(users.name);

    const assignments = await db
      .select({
        userId: userCustomRoles.userId,
        customRoleId: customRoles.id,
        customRoleName: customRoles.name,
        customRoleSlug: customRoles.slug,
        dataScope: customRoles.dataScope,
      })
      .from(userCustomRoles)
      .innerJoin(customRoles, eq(userCustomRoles.customRoleId, customRoles.id));

    const assignmentMap = new Map(assignments.map(a => [a.userId, a]));

    return allUsers.map(u => ({
      ...u,
      customRole: assignmentMap.get(u.id) ?? null,
    }));
  }),
});
