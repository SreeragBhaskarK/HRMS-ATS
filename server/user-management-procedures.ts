import { router, protectedProcedure, adminProcedure } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  changeUserStatus,
  bulkChangeStatus,
  bulkChangeRole,
  bulkDelete,
  getTeamLeads,
  getManagers,
  getUsersInTraining,
} from "./user-management-helpers";

export const userManagementRouter = router({
  // List all users with filters
  list: protectedProcedure
    .input(
      z.object({
        search: z.string().optional(),
        role: z.string().optional(),
        department: z.string().optional(),
        isActive: z.boolean().optional(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input, ctx }: { input: any; ctx: any }) => {
      try {
        const users = await listUsers(input);
        return { success: true, data: users };
      } catch (error) {
        console.error("Failed to list users:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to list users",
        });
      }
    }),

  // Get single user
  getById: adminProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }: { input: { userId: number } }) => {
      try {
        const user = await getUserById(input.userId);
        if (!user) {
          throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
        }
        return { success: true, data: user };
      } catch (error) {
        console.error("Failed to get user:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get user",
        });
      }
    }),

  // Create user
  create: adminProcedure
    .input(
      z.object({
        name: z.string(),
        email: z.string().email(),
        role: z.enum([
          "admin",
          "staff",
          "trainer",
          "customer",
          "manager",
          "team_lead",
          "agent",
        ]),
        department: z.string().optional(),
        managerId: z.number().optional(),
        teamLeadId: z.number().optional(),
        inTraining: z.boolean().optional(),
        trainingProgram: z.string().optional(),
        trainingStartDate: z.date().optional(),
        trainingEndDate: z.date().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }: { input: any; ctx: any }) => {
      try {
        const result = await createUser(input);
        const userId = (result as any).insertId || 0;
        return { success: true, userId };
      } catch (error) {
        console.error("Failed to create user:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create user",
        });
      }
    }),

  // Update user
  update: adminProcedure
    .input(
      z.object({
        userId: z.number(),
        name: z.string().optional(),
        email: z.string().email().optional(),
        role: z
          .enum([
            "admin",
            "staff",
            "trainer",
            "customer",
            "manager",
            "team_lead",
            "agent",
          ])
          .optional(),
        department: z.string().optional(),
        managerId: z.number().nullable().optional(),
        teamLeadId: z.number().nullable().optional(),
        inTraining: z.boolean().optional(),
        trainingProgram: z.string().optional(),
        trainingStartDate: z.date().optional(),
        trainingEndDate: z.date().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }: { input: any; ctx: any }) => {
      try {
        const { userId, ...updates } = input;
        await updateUser(userId, updates);
        return { success: true };
      } catch (error) {
        console.error("Failed to update user:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update user",
        });
      }
    }),

  // Delete user (soft delete)
  delete: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(
      async ({ input, ctx }: { input: { userId: number }; ctx: any }) => {
        try {
          await deleteUser(input.userId);
          return { success: true };
        } catch (error) {
          console.error("Failed to delete user:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to delete user",
          });
        }
      }
    ),

  // Change user status
  changeStatus: adminProcedure
    .input(z.object({ userId: z.number(), isActive: z.boolean() }))
    .mutation(
      async ({
        input,
        ctx,
      }: {
        input: { userId: number; isActive: boolean };
        ctx: any;
      }) => {
        try {
          await changeUserStatus(input.userId, input.isActive);
          return { success: true };
        } catch (error) {
          console.error("Failed to change user status:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to change user status",
          });
        }
      }
    ),

  // Bulk delete users
  bulkDelete: adminProcedure
    .input(z.object({ userIds: z.array(z.number()) }))
    .mutation(
      async ({ input, ctx }: { input: { userIds: number[] }; ctx: any }) => {
        try {
          const result = await bulkDelete(input.userIds);
          return result;
        } catch (error) {
          console.error("Failed to bulk delete users:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to bulk delete users",
          });
        }
      }
    ),

  // Bulk change status
  bulkChangeStatus: adminProcedure
    .input(z.object({ userIds: z.array(z.number()), isActive: z.boolean() }))
    .mutation(
      async ({
        input,
        ctx,
      }: {
        input: { userIds: number[]; isActive: boolean };
        ctx: any;
      }) => {
        try {
          const result = await bulkChangeStatus(input.userIds, input.isActive);
          return result;
        } catch (error) {
          console.error("Failed to bulk change status:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to bulk change status",
          });
        }
      }
    ),

  // Bulk change role
  bulkChangeRole: adminProcedure
    .input(z.object({ userIds: z.array(z.number()), role: z.string() }))
    .mutation(
      async ({
        input,
        ctx,
      }: {
        input: { userIds: number[]; role: string };
        ctx: any;
      }) => {
        try {
          const result = await bulkChangeRole(input.userIds, input.role);
          return result;
        } catch (error) {
          console.error("Failed to bulk change role:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to bulk change role",
          });
        }
      }
    ),

  // Get team leads
  getTeamLeads: protectedProcedure.query(async () => {
    try {
      const teamLeads = await getTeamLeads();
      return { success: true, data: teamLeads };
    } catch (error) {
      console.error("Failed to get team leads:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to get team leads",
      });
    }
  }),

  // Get managers
  getManagers: protectedProcedure.query(async () => {
    try {
      const managers = await getManagers();
      return { success: true, data: managers };
    } catch (error) {
      console.error("Failed to get managers:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to get managers",
      });
    }
  }),

  // Get users in training
  getUsersInTraining: protectedProcedure.query(async () => {
    try {
      const usersInTraining = await getUsersInTraining();
      return { success: true, data: usersInTraining };
    } catch (error) {
      console.error("Failed to get users in training:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to get users in training",
      });
    }
  }),
});
