import { router, adminProcedure } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createUser } from "./user-management-helpers";

export const userImportRouter = router({
  // Bulk import users from CSV
  bulkImportCSV: adminProcedure
    .input(
      z.object({
        users: z.array(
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
          })
        ),
      })
    )
    .mutation(async ({ input }) => {
      let successCount = 0;
      let failureCount = 0;
      const errors: string[] = [];

      for (const user of input.users) {
        try {
          await createUser({
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            managerId: user.managerId,
            teamLeadId: user.teamLeadId,
            isActive: true,
          });
          successCount++;
        } catch (error) {
          failureCount++;
          errors.push(
            `Failed to create user ${user.email}: ${(error as Error).message}`
          );
        }
      }

      if (failureCount > 0 && successCount === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Failed to import any users. Errors: ${errors.join("; ")}`,
        });
      }

      return {
        successCount,
        failureCount,
        errors: errors.slice(0, 5), // Return first 5 errors
      };
    }),
});
