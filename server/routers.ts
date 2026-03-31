import { COOKIE_NAME } from "@shared/const";

import { systemRouter } from "./_core/systemRouter";
import { profileLayoutRouter } from "./routers/profileLayout";
import { contractsRouter, contractTemplatesRouter } from "./routers/contracts";
import { emailTemplatesRouter } from "./routers/emailTemplates";
import { customRolesRouter } from "./routers/customRoles";
import { teamsRouter } from "./routers/teams";
import { impersonationRouter } from "./routers/impersonation";
import { atsRouter } from "./routers/ats";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { sdk } from "./_core/sdk";
import {
  loginWithEmailPassword,
  createUserWithPassword,
  requestPasswordReset,
  resetPasswordWithToken,
  changePassword,
  enableGoogleAuthForUser,
  disableGoogleAuthForUser,
  adminResetUserPassword,
} from "./auth-helpers";
import { notifyOwner } from "./_core/notification";
import { TRPCError } from "@trpc/server";
import { getSessionCookieOptions as getSessionCookieOptionsImport } from "./_core/cookies";
const getSessionCookieOptions = getSessionCookieOptionsImport;
import { z } from "zod";
import { Decimal } from "decimal.js";
import { getDb } from "./db";
import { pipelineWebSocketServer } from "./websocket";
import { customRoles, userCustomRoles } from "../drizzle/schema";
import { eq, desc, asc, sql, and, ne } from "drizzle-orm";
import { userManagementRouter } from "./user-management-procedures";
import { userImportRouter } from "./user-management-import";
import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getRolePermissions,
  upsertRolePermission,
  getLeadStages,
  createLeadStage,
  updateLeadStage,
  deleteLeadStage,
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead,
  getLeadsStats,
  getCandidates,
  getCandidateById,
  createCandidate,
  updateCandidate,
  deleteCandidate,
  getCandidateStats,
  convertCandidateToLead,
  getCustomers,
  getCustomerById,
  getCustomerByUserId,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerStats,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  getMeetings,
  getMeetingById,
  createMeeting,
  updateMeeting,
  deleteMeeting,
  getMeetingAttendees,
  addMeetingAttendee,
  getTrainingSessions,
  createTrainingSession,
  updateTrainingSession,
  deleteTrainingSession,
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  getRevenueStats,
  getPayments,
  createPayment,
  updatePayment,
  getActivityLogs,
  createActivityLog,
  getNotifications,
  createNotification,
  markNotificationRead,
  markAllNotificationsRead,
  getCallLogs,
  createCallLog,
  getCalendarEvents,
  upsertCalendarEvent,
  getLeadFieldDefinitions,
  getLeadFieldDefinitionById,
  createLeadFieldDefinition,
  updateLeadFieldDefinition,
  deleteLeadFieldDefinition,
  getLeadFieldValues,
  upsertLeadFieldValue,
  getLeadAssignments,
  setLeadAssignments,
  getLeadsByAssignedUser,
  logResumeParsing,
  getResumeParsingAnalytics,
  createStaffUser,
  getLeadTabs,
  upsertLeadTab,
  deleteLeadTab,
  getLeadNotes,
  createLeadNote,
  updateLeadNote,
  deleteLeadNote,
  deliverNoteToUsers,
  markNoteSeen,
  getNoteReadStatus,
  getNoteReadStatusWithAccess,
  createNoteMentions,
  getLeadAttachments,
  createLeadAttachment,
  deleteLeadAttachment,
  getLeadReminders,
  createLeadReminder,
  updateLeadReminder,
  deleteLeadReminder,
  getLeadActivityTimeline,
  getSubscriptions,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  deleteSubscription,
  getSubscriptionInvoices,
  createSubscriptionInvoice,
  updateSubscriptionInvoice,
  recordSubscriptionPayment,
  getRecruiterPerformanceReport,
  getConversionReport,
  getMonthlyRevenueReport,
  getRevenueForecast,
  getFinancialDashboardStats,
  getIntegrationSettings,
  updateIntegrationSettings,
  getLeadsCountByCategory,
  getLeadsCountByStatus,
  getLeadsCountByBackoutReason,
  createCandidateJourney,
  getCandidateJourneyById,
  getCandidateJourneyByCandidate,
  updateCandidateJourney,
  logRecruitmentActivity,
  getRecruitmentActivities,
  logTrainingActivity,
  getTrainingActivities,
  logMarketingActivity,
  getMarketingActivities,
  logDepartmentActivity,
  getDepartmentActivityLog,
  getRecruitmentMetrics,
  getTrainingMetrics,
  getMarketingMetrics,
  getCandidateJourneyTimeline,
} from "./db";
import {
  categories,
  statuses,
  backoutReasons,
  workflowTemplates,
} from "../drizzle/schema";
import { encryptData, decryptData } from "./encryption";

// ─── Role-based middleware ────────────────────────────────────────────────────
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin")
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required",
    });
  return next({ ctx });
});

const staffOrAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!["admin", "staff"].includes(ctx.user.role))
    throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx });
});

const trainerOrAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!["admin", "trainer"].includes(ctx.user.role))
    throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx });
});

// ─── Helper to log activity ───────────────────────────────────────────────────
async function logActivity(
  userId: number,
  action: string,
  entityType: string,
  entityId: number,
  description: string
) {
  try {
    await createActivityLog({
      userId,
      action,
      entityType,
      entityId,
      description,
    });
  } catch {}
}

// ─── Users Router ─────────────────────────────────────────────────────────────
const usersRouter = router({
  list: protectedProcedure
    .input(z.object({ role: z.string().optional() }))
    .query(async ({ input, ctx }) => {
      // Admin can see all users
      if (ctx.user.role === "admin") {
        return getAllUsers(input.role);
      }

      // Manager can see their team leads and agents
      if (ctx.user.role === "manager") {
        const { getAccessibleUserIds } = await import("./roleBasedFiltering");
        const accessibleIds = await getAccessibleUserIds(
          {
            id: ctx.user.id,
            role: ctx.user.role,
            managerId: ctx.user.managerId,
          },
          await getDb()
        );
        const allUsers = await getAllUsers();
        return allUsers.filter(
          (u: any) => accessibleIds.includes(u.id) || u.id === ctx.user.id
        );
      }

      // Team lead can see their agents
      if (ctx.user.role === "team_lead") {
        const { getAccessibleUserIds } = await import("./roleBasedFiltering");
        const accessibleIds = await getAccessibleUserIds(
          {
            id: ctx.user.id,
            role: ctx.user.role,
            managerId: ctx.user.managerId,
          },
          await getDb()
        );
        const allUsers = await getAllUsers();
        return allUsers.filter(
          (u: any) => accessibleIds.includes(u.id) || u.id === ctx.user.id
        );
      }

      // Agents can only see themselves
      const user = await getUserById(ctx.user.id);
      return user ? [user] : [];
    }),
  getById: adminProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getUserById(input.id)),
  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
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
        managerId: z.number().optional().nullable(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      await updateUser(id, data);
      await logActivity(
        ctx.user.id,
        "updated_user",
        "user",
        id,
        `Updated user #${id}`
      );
      return { success: true };
    }),
  create: adminProcedure
    .input(
      z.object({
        name: z.string(),
        email: z.string().email(),
        phone: z.string().optional(),
        role: z.union([
          z.enum([
            "admin",
            "staff",
            "trainer",
            "customer",
            "manager",
            "team_lead",
            "agent",
          ]),
          z.string().regex(/^custom-\d+$/),
        ]),
        password: z.string().min(6),
        managerId: z.number().optional().nullable(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        // Handle custom role
        if (input.role.startsWith("custom-")) {
          const customRoleId = parseInt(input.role.split("-")[1], 10);
          // Create user with default staff role first
          await createUserWithPassword({ ...input, role: "staff" });
          // Get the last created user and assign custom role
          const users = await getAllUsers();
          const newUser = users[users.length - 1];
          if (newUser) {
            const db = await getDb();
            if (db) {
              await db
                .insert(userCustomRoles)
                .values({
                  userId: newUser.id,
                  customRoleId,
                  assignedBy: ctx.user.id,
                })
                .catch(() => {}); // Silently fail if custom role assignment fails
            }
          }
          await logActivity(
            ctx.user.id,
            "created_user",
            "user",
            0,
            `Created user: ${input.name} with custom role #${customRoleId}`
          );
        } else {
          // Built-in role
          await createUserWithPassword(input);
          await logActivity(
            ctx.user.id,
            "created_user",
            "user",
            0,
            `Created user: ${input.name} (${input.role})`
          );
        }
        return { success: true, message: "User created successfully" };
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: (error as Error).message,
        });
      }
    }),
  resetPassword: adminProcedure
    .input(z.object({ userId: z.number(), newPassword: z.string().min(6) }))
    .mutation(async ({ input, ctx }) => {
      try {
        await adminResetUserPassword(input.userId, input.newPassword);
        await logActivity(
          ctx.user.id,
          "reset_user_password",
          "user",
          input.userId,
          `Reset password for user #${input.userId}`
        );
        return { success: true, message: "Password has been reset" };
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: (error as Error).message,
        });
      }
    }),
  // Duplicate update removed - already defined above
  toggleStatus: adminProcedure
    .input(z.object({ userId: z.number(), isActive: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      try {
        await updateUser(input.userId, { isActive: input.isActive });
        const status = input.isActive ? "activated" : "deactivated";
        await logActivity(
          ctx.user.id,
          `${status}_user`,
          "user",
          input.userId,
          `${status === "activated" ? "Activated" : "Deactivated"} user #${input.userId}`
        );
        return { success: true, message: `User ${status} successfully` };
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: (error as Error).message,
        });
      }
    }),
  delete: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      try {
        await deleteUser(input.userId);
        await logActivity(
          ctx.user.id,
          "deleted_user",
          "user",
          input.userId,
          `Deleted user #${input.userId}`
        );
        return { success: true, message: "User deleted successfully" };
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: (error as Error).message,
        });
      }
    }),
  deactivate: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deleteUser(input.id);
      await logActivity(
        ctx.user.id,
        "deactivated_user",
        "user",
        input.id,
        `Deactivated user #${input.id}`
      );
      return { success: true };
    }),
  enableGoogleAuth: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await enableGoogleAuthForUser(input.userId);
      await logActivity(
        ctx.user.id,
        "enabled_google_auth",
        "user",
        input.userId,
        `Enabled Google auth for user #${input.userId}`
      );
      return { success: true };
    }),
  disableGoogleAuth: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await disableGoogleAuthForUser(input.userId);
      await logActivity(
        ctx.user.id,
        "disabled_google_auth",
        "user",
        input.userId,
        `Disabled Google auth for user #${input.userId}`
      );
      return { success: true };
    }),
  getRoles: protectedProcedure.query(async () => {
    const db = await getDb();
    // Fetch custom roles from database
    const customRolesList = await db
      .select()
      .from(customRoles)
      .orderBy(asc(customRoles.name));
    // Built-in roles
    const builtInRoles = [
      { id: 0, name: "Admin", slug: "admin", type: "builtin" },
      { id: 1, name: "Staff", slug: "staff", type: "builtin" },
      { id: 2, name: "Trainer", slug: "trainer", type: "builtin" },
      { id: 3, name: "Customer", slug: "customer", type: "builtin" },
    ];
    // Combine and return
    return {
      builtIn: builtInRoles,
      custom: customRolesList.map(r => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        type: "custom",
      })),
    };
  }),
  assignCustomRole: adminProcedure
    .input(z.object({ userId: z.number(), customRoleId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      // Delete existing custom role assignment
      await db
        .delete(userCustomRoles)
        .where(eq(userCustomRoles.userId, input.userId));
      // Assign new custom role
      await db.insert(userCustomRoles).values({
        userId: input.userId,
        customRoleId: input.customRoleId,
        assignedBy: ctx.user.id,
      });
      await logActivity(
        ctx.user.id,
        "assigned_custom_role",
        "user",
        input.userId,
        `Assigned custom role #${input.customRoleId} to user #${input.userId}`
      );
      return { success: true };
    }),
  removeCustomRole: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      await db
        .delete(userCustomRoles)
        .where(eq(userCustomRoles.userId, input.userId));
      await logActivity(
        ctx.user.id,
        "removed_custom_role",
        "user",
        input.userId,
        `Removed custom role from user #${input.userId}`
      );
      return { success: true };
    }),
  updateNotificationPreference: protectedProcedure
    .input(
      z.object({
        userId: z.number(),
        notificationPreference: z.enum([
          "right-to-left",
          "left-to-right",
          "bell-only",
        ]),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.id !== input.userId && ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only update your own notification preference",
        });
      }

      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database connection failed",
        });

      const { users } = await import("../drizzle/schema");
      await db
        .update(users)
        .set({ notificationPreference: input.notificationPreference })
        .where(eq(users.id, input.userId));

      await logActivity(
        ctx.user.id,
        "updated_notification_preference",
        "user",
        input.userId,
        `Updated notification preference to ${input.notificationPreference}`
      );
      return { success: true };
    }),
}); // End of usersRouter

// ─── Admin Router(Integration Settings) ──────────────────────────────────────
const adminRouter = router({
  getIntegrationSettings: adminProcedure.query(async () => {
    const googleSettings = await getIntegrationSettings("google_calendar");
    const zoomSettings = await getIntegrationSettings("zoom");
    const stripeSettings = await getIntegrationSettings("stripe");

    const result: any = {
      googleCalendar: { clientId: "", clientSecret: "" },
      zoom: { accountId: "", clientId: "", clientSecret: "" },
      stripe: { publishableKey: "", secretKey: "" },
    };

    if (googleSettings?.encryptedConfig) {
      try {
        result.googleCalendar = decryptData(googleSettings.encryptedConfig);
      } catch (e) {
        console.error("Failed to decrypt Google Calendar settings", e);
      }
    }

    if (zoomSettings?.encryptedConfig) {
      try {
        result.zoom = decryptData(zoomSettings.encryptedConfig);
      } catch (e) {
        console.error("Failed to decrypt Zoom settings", e);
      }
    }

    if (stripeSettings?.encryptedConfig) {
      try {
        result.stripe = decryptData(stripeSettings.encryptedConfig);
      } catch (e) {
        console.error("Failed to decrypt Stripe settings", e);
      }
    }

    return result;
  }),

  updateIntegrationSettings: adminProcedure
    .input(
      z.object({
        googleCalendar: z.object({
          clientId: z.string(),
          clientSecret: z.string(),
        }),
        zoom: z.object({
          accountId: z.string(),
          clientId: z.string(),
          clientSecret: z.string(),
        }),
        stripe: z.object({
          publishableKey: z.string(),
          secretKey: z.string(),
        }),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const googleEncrypted = encryptData({
          clientId: input.googleCalendar.clientId,
          clientSecret: input.googleCalendar.clientSecret,
        });
        await updateIntegrationSettings(
          "google_calendar",
          googleEncrypted,
          ctx.user.id
        );

        const zoomEncrypted = encryptData({
          accountId: input.zoom.accountId,
          clientId: input.zoom.clientId,
          clientSecret: input.zoom.clientSecret,
        });
        await updateIntegrationSettings("zoom", zoomEncrypted, ctx.user.id);

        const stripeEncrypted = encryptData({
          publishableKey: input.stripe.publishableKey,
          secretKey: input.stripe.secretKey,
        });
        await updateIntegrationSettings("stripe", stripeEncrypted, ctx.user.id);

        await logActivity(
          ctx.user.id,
          "updated_integration_settings",
          "integration",
          0,
          "Updated integration settings"
        );

        return {
          success: true,
          message: "Integration settings updated successfully",
        };
      } catch (error) {
        console.error("Failed to update integration settings", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update integration settings",
        });
      }
    }),

  testIntegrationConnection: adminProcedure
    .input(z.object({ service: z.enum(["google_calendar", "zoom", "stripe"]) }))
    .mutation(async ({ input }) => {
      try {
        if (input.service === "google_calendar") {
          const settings = await getIntegrationSettings("google_calendar");
          if (!settings?.encryptedConfig) {
            return {
              success: false,
              message: "Google Calendar credentials not configured",
            };
          }
          try {
            const config = decryptData(settings.encryptedConfig);
            if (!config.clientId || !config.clientSecret) {
              return {
                success: false,
                message: "Missing Client ID or Client Secret",
              };
            }
            if (!config.clientId.includes("apps.googleusercontent.com")) {
              return {
                success: false,
                message: "Invalid Google Client ID format",
              };
            }
            return {
              success: true,
              message:
                "Google Calendar credentials are valid and properly configured",
            };
          } catch (e) {
            return { success: false, message: "Failed to decrypt credentials" };
          }
        } else if (input.service === "zoom") {
          const settings = await getIntegrationSettings("zoom");
          if (!settings?.encryptedConfig) {
            return {
              success: false,
              message: "Zoom credentials not configured",
            };
          }
          try {
            const config = decryptData(settings.encryptedConfig);
            if (!config.accountId || !config.clientId || !config.clientSecret) {
              return {
                success: false,
                message: "Missing Account ID, Client ID, or Client Secret",
              };
            }
            return {
              success: true,
              message: "Zoom credentials are valid and properly configured",
            };
          } catch (e) {
            return { success: false, message: "Failed to decrypt credentials" };
          }
        } else if (input.service === "stripe") {
          const settings = await getIntegrationSettings("stripe");
          if (!settings?.encryptedConfig) {
            return {
              success: false,
              message: "Stripe credentials not configured",
            };
          }
          try {
            const config = decryptData(settings.encryptedConfig);
            if (!config.publishableKey || !config.secretKey) {
              return {
                success: false,
                message: "Missing Publishable Key or Secret Key",
              };
            }
            if (!config.publishableKey.startsWith("pk_")) {
              return {
                success: false,
                message: "Invalid Stripe Publishable Key format",
              };
            }
            if (!config.secretKey.startsWith("sk_")) {
              return {
                success: false,
                message: "Invalid Stripe Secret Key format",
              };
            }
            return {
              success: true,
              message: "Stripe credentials are valid and properly configured",
            };
          } catch (e) {
            return { success: false, message: "Failed to decrypt credentials" };
          }
        }
        return { success: false, message: "Unknown service" };
      } catch (error) {
        console.error("Failed to test integration connection", error);
        return { success: false, message: "Connection test failed" };
      }
    }),
});

// ─── Permissions Router ───────────────────────────────────────────────────────
const permissionsRouter = router({
  list: protectedProcedure
    .input(z.object({ role: z.string().optional() }))
    .query(({ input }) => getRolePermissions(input.role)),
  upsert: adminProcedure
    .input(
      z.object({
        role: z.enum(["staff", "trainer", "customer"]),
        module: z.string(),
        canView: z.boolean(),
        canCreate: z.boolean(),
        canEdit: z.boolean(),
        canDelete: z.boolean(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await upsertRolePermission(input);
      await logActivity(
        ctx.user.id,
        "updated_permission",
        "permission",
        0,
        `Updated ${input.role} permissions for ${input.module}`
      );
      return { success: true };
    }),
});

// ─── Lead Stages Router ───────────────────────────────────────────────────────
const leadStagesRouter = router({
  list: protectedProcedure.query(() => getLeadStages()),
  create: adminProcedure
    .input(
      z.object({
        name: z.string(),
        color: z.string().optional(),
        position: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createLeadStage({
        name: input.name,
        color: input.color ?? "#6366f1",
        position: input.position ?? 0,
      });
      await logActivity(
        ctx.user.id,
        "created_lead_stage",
        "lead_stage",
        0,
        `Created stage: ${input.name}`
      );
      return { success: true };
    }),
  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        color: z.string().optional(),
        position: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      await updateLeadStage(id, data);
      return { success: true };
    }),
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deleteLeadStage(input.id);
      return { success: true };
    }),
  bulkDelete: adminProcedure
    .input(z.object({ stageIds: z.array(z.number()) }))
    .mutation(async ({ input, ctx }) => {
      for (const stageId of input.stageIds) {
        await deleteLeadStage(stageId);
      }
      return { success: true, deletedCount: input.stageIds.length };
    }),
  reorder: adminProcedure
    .input(z.array(z.object({ id: z.number(), position: z.number() })))
    .mutation(async ({ input }) => {
      for (const { id, position } of input) {
        await updateLeadStage(id, { position });
      }
      return { success: true };
    }),
});

// ─── Leads Router ─────────────────────────────────────────────────────────────
const leadsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        stageId: z.number().optional(),
        assignedToId: z.number().optional(),
        status: z.string().optional(),
        search: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      let result: any[] = [];
      if (ctx.user.role === "admin") {
        result = await getLeads(input);
        console.log(
          "[Leads.list] Admin user, returning leads:",
          result?.length || 0
        );
      } else {
        const { resolveVisibility } = await import("./visibility");
        const vis = await resolveVisibility(ctx.user.id, ctx.user.role);
        if (vis.scope === "global") result = await getLeads(input);
        else if (
          vis.scope === "team" &&
          vis.teamMemberIds &&
          vis.teamMemberIds.length > 0
        ) {
          result = await getLeads({
            ...input,
            visibilityUserIds: vis.teamMemberIds,
          });
        } else {
          result = await getLeads({ ...input, assignedToId: ctx.user.id });
        }
      }
      return result.map((item: any) => ({
        ...item.lead,
        assignedTo: item.assignedTo,
        stage: item.stage,
      }));
    }),
  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getLeadById(input.id)),
  stats: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role === "admin") return getLeadsStats();
    const { resolveVisibility } = await import("./visibility");
    const vis = await resolveVisibility(ctx.user.id, ctx.user.role);
    if (vis.scope === "global") return getLeadsStats();
    const userIds =
      vis.scope === "team" && vis.teamMemberIds
        ? vis.teamMemberIds
        : [ctx.user.id];
    return getLeadsStats(userIds);
  }),
  create: staffOrAdminProcedure
    .input(
      z.object({
        name: z.string().min(1, "Lead name is required"),
        email: z
          .string()
          .email()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        phone: z
          .string()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        company: z
          .string()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        source: z
          .string()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        stageId: z.number().optional().nullable(),
        assignedToId: z.number().optional().nullable(),
        value: z
          .union([z.string(), z.number()])
          .optional()
          .nullable()
          .transform(v => {
            if (v === null || v === undefined || v === "") return null;
            const n = typeof v === "number" ? v : parseFloat(String(v));
            return isNaN(n) ? null : String(n);
          }),
        notes: z
          .string()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        priority: z
          .enum(["low", "medium", "high"])
          .optional()
          .default("medium"),
        expectedCloseDate: z.date().optional().nullable(),
        resumeUrl: z.string().optional().nullable(),
        resumeKey: z.string().optional().nullable(),
        resumeUploadedAt: z.date().optional().nullable(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Extract resume data before creating lead
      const { resumeUrl, resumeKey, resumeUploadedAt, ...leadData } = input;

      // Strip undefined keys so Drizzle doesn't try to set them
      const cleanData = Object.fromEntries(
        Object.entries(leadData).filter(([, v]) => v !== undefined)
      );
      const result = await createLead(cleanData as any);

      // Auto-assign creator as recruiter to the lead they create
      let leadId: number | null = null;
      if (result && Array.isArray(result) && result.length > 0) {
        leadId = (result[0] as any).insertId;
        if (leadId) {
          try {
            await setLeadAssignments(leadId, [
              { userId: ctx.user.id, assignmentRole: "recruiter" },
            ]);
          } catch (error) {
            console.error("Failed to auto-assign creator to lead:", error);
          }
        }
      }

      // Create attachment record if resume was provided
      if (leadId && resumeUrl && resumeKey) {
        try {
          const { createLeadAttachment } = await import("./db");
          const filename = `resume-${leadId}.pdf`;
          await createLeadAttachment({
            leadId,
            uploaderId: ctx.user.id,
            filename,
            fileUrl: resumeUrl,
            fileKey: resumeKey,
            mimeType: "application/pdf",
            fileSize: 0, // Size will be tracked in S3
          });
        } catch (error) {
          console.warn("Failed to create resume attachment:", error);
          // Continue without attachment - don't fail the lead creation
        }
      }

      await logActivity(
        ctx.user.id,
        "created_lead",
        "lead",
        0,
        `Created: ${input.name}`
      );
      return { success: true };
    }),

  update: staffOrAdminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        email: z
          .string()
          .email()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        phone: z
          .string()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        company: z
          .string()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        source: z
          .string()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        stageId: z.number().optional().nullable(),
        assignedToId: z.number().optional().nullable(),
        value: z
          .union([z.string(), z.number()])
          .optional()
          .nullable()
          .transform(v => {
            if (v === null || v === undefined || v === "") return null;
            const n = typeof v === "number" ? v : parseFloat(String(v));
            return isNaN(n) ? null : String(n);
          }),
        notes: z
          .string()
          .optional()
          .nullable()
          .or(z.literal(""))
          .transform(v => (v === "" ? null : v)),
        status: z.enum(["open", "won", "lost"]).optional(),
        priority: z.enum(["low", "medium", "high"]).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...rest } = input;
      // Only include keys that were explicitly provided (not undefined)
      const data = Object.fromEntries(
        Object.entries(rest).filter(([, v]) => v !== undefined)
      );

      // Get current lead to track changes
      const currentLead = await getLeadById(id);
      const { recordFieldChange } = await import("./db");

      // Record field changes
      for (const [field, newValue] of Object.entries(data)) {
        const oldValue = (currentLead as any)?.[field];
        if (oldValue !== newValue) {
          await recordFieldChange(
            id,
            ctx.user.id,
            field,
            oldValue,
            newValue,
            "field_edit"
          );
        }
      }

      await updateLead(id, data);
      await logActivity(ctx.user.id, "updated_lead", "lead", id, `Updated`);
      return { success: true };
    }),
  updateStage: protectedProcedure
    .input(z.object({ id: z.number(), stageId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await updateLead(input.id, { stageId: input.stageId });
      await logActivity(
        ctx.user.id,
        "moved_lead_stage",
        "lead",
        input.id,
        `Moved lead #${input.id} to stage #${input.stageId}`
      );
      return { success: true };
    }),
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deleteLead(input.id);
      await logActivity(
        ctx.user.id,
        "deleted_lead",
        "lead",
        input.id,
        `Deleted lead #${input.id}`
      );
      return { success: true };
    }),
  bulkDelete: adminProcedure
    .input(z.object({ leadIds: z.array(z.number()) }))
    .mutation(async ({ input, ctx }) => {
      for (const leadId of input.leadIds) {
        await deleteLead(leadId);
        await logActivity(
          ctx.user.id,
          "deleted_lead",
          "lead",
          leadId,
          `Deleted lead #${leadId}`
        );
      }
      return { success: true, deletedCount: input.leadIds.length };
    }),
  // Multi-assign: get assignments for a lead
  getAssignments: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(({ input }) => getLeadAssignments(input.leadId)),
  // Multi-assign: set assignments for a lead (replaces all)
  setAssignments: staffOrAdminProcedure
    .input(
      z.object({
        leadId: z.number(),
        assignments: z.array(
          z.object({
            userId: z.number(),
            assignmentRole: z.enum([
              "recruiter",
              "trainer",
              "marketing",
              "other",
            ]),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Get current assignments to detect changes
      const currentAssignments = await getLeadAssignments(input.leadId);
      const lead = await getLeadById(input.leadId);
      const { recordAssignmentChange } = await import("./db");

      // Record removed assignments
      for (const current of currentAssignments) {
        const stillAssigned = input.assignments.some(
          a => a.userId === current.userId
        );
        if (!stillAssigned) {
          await recordAssignmentChange(
            input.leadId,
            current.userId,
            "unassigned",
            current.assignmentRole,
            undefined,
            ctx.user.id
          );
        }
      }

      // Record new and changed assignments
      for (const assignment of input.assignments) {
        const current = currentAssignments.find(
          a => a.userId === assignment.userId
        );
        if (!current) {
          // New assignment
          await recordAssignmentChange(
            input.leadId,
            assignment.userId,
            "assigned",
            assignment.assignmentRole,
            undefined,
            ctx.user.id
          );
        } else if (current.assignmentRole !== assignment.assignmentRole) {
          // Role changed
          await recordAssignmentChange(
            input.leadId,
            assignment.userId,
            "role_changed",
            assignment.assignmentRole,
            current.assignmentRole,
            ctx.user.id
          );
        }
      }

      await setLeadAssignments(input.leadId, input.assignments);
      await logActivity(
        ctx.user.id,
        "updated_lead_assignments",
        "lead",
        input.leadId,
        `Updated assignments for lead #${input.leadId}`
      );
      return { success: true };
    }),
  // Get leads assigned to a specific user
  listByAssignedUser: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getLeadsByAssignedUser(input.userId)),
  // Custom field values for a lead
  getFieldValues: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(({ input }) => getLeadFieldValues(input.leadId)),
  setFieldValues: staffOrAdminProcedure
    .input(
      z.object({
        leadId: z.number(),
        values: z.array(
          z.object({
            fieldDefinitionId: z.number(),
            value: z.string().nullable(),
          })
        ),
      })
    )
    .mutation(async ({ input }) => {
      for (const v of input.values) {
        await upsertLeadFieldValue(input.leadId, v.fieldDefinitionId, v.value);
      }
      return { success: true };
    }),
  convertToCustomer: staffOrAdminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const lead = await getLeadById(input.id);
      if (!lead) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Lead not found" });
      }
      const customerData = {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        notes: lead.notes,
        isActive: true,
      };

      const result = await createCustomer(customerData as any);
      const customerId = Array.isArray(result)
        ? (result[0] as any).insertId
        : 0;

      await updateLead(input.id, { status: "won" });
      await logActivity(
        ctx.user.id,
        "converted_lead_to_customer",
        "lead",
        input.id,
        `Converted lead #${input.id} to customer #${customerId}`
      );

      return { success: true, customerId };
    }),
  // Parse resume and extract candidate data
  parseResume: staffOrAdminProcedure
    .input(
      z.object({
        fileContent: z.string(), // base64 encoded file
        fileName: z.string(),
        mimeType: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const { parseResumeWithLLM, mapResumeDataToLeadFields } = await import(
          "./resumeParser"
        );
        const { storagePut } = await import("./storage");

        // Convert base64 to buffer
        const buffer = Buffer.from(input.fileContent, "base64");

        // Parse resume with LLM
        const parsedData = await parseResumeWithLLM(buffer, input.mimeType);

        // Get custom field definitions for dynamic mapping
        const customFields = await getLeadFieldDefinitions();

        // Map parsed data to lead fields
        const mappedData = mapResumeDataToLeadFields(parsedData, customFields);

        // Upload resume file to S3
        let resumeUrl: string | undefined;
        let resumeKey: string | undefined;
        try {
          const fileExtension = input.fileName.split(".").pop() || "pdf";
          const randomSuffix = Math.random().toString(36).substring(2, 9);
          const s3Key = `resumes/${ctx.user.id}/${Date.now()}-${randomSuffix}.${fileExtension}`;

          const uploadResult = await storagePut(s3Key, buffer, input.mimeType);
          resumeUrl = uploadResult.url;
          resumeKey = s3Key;
        } catch (uploadError) {
          console.warn("Resume S3 upload failed:", uploadError);
          // Continue without S3 upload - don't fail the entire operation
        }

        // Log activity
        await logActivity(
          ctx.user.id,
          "parsed_resume",
          "lead",
          0,
          `Parsed: ${input.fileName}`
        );

        return {
          success: true,
          parsedData: mappedData,
          rawData: parsedData,
          resumeUrl,
          resumeKey,
        };
      } catch (error) {
        console.error("Resume parsing error:", error);
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Failed to parse resume: ${(error as Error).message}`,
        });
      }
    }),

  batchParseResumes: staffOrAdminProcedure
    .input(
      z.object({
        files: z.array(
          z.object({
            fileContent: z.string(),
            fileName: z.string(),
            mimeType: z.string(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { parseResumeWithLLM, mapResumeDataToLeadFields } = await import(
        "./resumeParser"
      );
      const { storagePut } = await import("./storage");
      const { getLeadFieldDefinitions } = await import("./db");

      const results = [];
      let successful = 0;
      let failed = 0;

      for (const file of input.files) {
        try {
          const buffer = Buffer.from(file.fileContent, "base64");
          const parsedData = await parseResumeWithLLM(buffer, file.mimeType);
          const customFields = await getLeadFieldDefinitions();
          const mappedData = mapResumeDataToLeadFields(
            parsedData,
            customFields
          );

          let resumeUrl: string | undefined;
          let resumeKey: string | undefined;
          try {
            const fileExtension = file.fileName.split(".").pop() || "pdf";
            const randomSuffix = Math.random().toString(36).substring(2, 9);
            const s3Key = `resumes/${ctx.user.id}/${Date.now()}-${randomSuffix}.${fileExtension}`;
            const uploadResult = await storagePut(s3Key, buffer, file.mimeType);
            resumeUrl = uploadResult.url;
            resumeKey = s3Key;
          } catch (uploadError) {
            console.warn("Resume S3 upload failed:", uploadError);
          }

          results.push({
            fileName: file.fileName,
            success: true,
            parsedData: mappedData,
            resumeUrl,
            resumeKey,
          });
          successful++;
        } catch (error) {
          results.push({
            fileName: file.fileName,
            success: false,
            error: (error as Error).message,
          });
          failed++;
        }
      }

      await logActivity(
        ctx.user.id,
        "batch_parsed_resumes",
        "lead",
        0,
        `Batch parsed ${input.files.length} resumes: ${successful} successful, ${failed} failed`
      );

      return {
        total: input.files.length,
        successful,
        failed,
        results,
      };
    }),

  bulkCreate: staffOrAdminProcedure
    .input(
      z.object({
        leads: z.array(
          z.object({
            name: z.string().min(1),
            email: z.string().email().optional().nullable(),
            phone: z.string().optional().nullable(),
            company: z.string().optional().nullable(),
            source: z.string().optional().nullable(),
            stageId: z.number().optional().nullable(),
            assignedToId: z.number().optional().nullable(),
            value: z.union([z.string(), z.number()]).optional().nullable(),
            notes: z.string().optional().nullable(),
            priority: z
              .enum(["low", "medium", "high"])
              .optional()
              .default("medium"),
            expectedCloseDate: z.date().optional().nullable(),
            resumeUrl: z.string().optional().nullable(),
            resumeKey: z.string().optional().nullable(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      let createdCount = 0;
      const errors: any[] = [];

      for (const leadData of input.leads) {
        try {
          const cleanData = Object.fromEntries(
            Object.entries(leadData).filter(([, v]) => v !== undefined)
          );

          // Ensure required fields have defaults and auto-assign to current user
          const finalData = {
            status: "open" as const,
            priority: "medium" as const,
            assignedToId: ctx.user.id,
            ...cleanData,
          };

          await createLead(finalData as any);
          createdCount++;
          await logActivity(
            ctx.user.id,
            "created_lead",
            "lead",
            0,
            `Created lead: ${leadData.name}`
          );
        } catch (error) {
          errors.push({
            name: leadData.name,
            error: (error as Error).message,
          });
        }
      }

      return {
        createdCount,
        totalAttempted: input.leads.length,
        errors,
      };
    }),
  // Collaborative Editing: Acquire edit lock
  acquireEditLock: protectedProcedure
    .input(
      z.object({
        leadId: z.number(),
        durationMinutes: z.number().optional().default(30),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { acquireEditLock, getEditLock } = await import("./db");
      const success = await acquireEditLock(
        input.leadId,
        ctx.user.id,
        input.durationMinutes
      );
      if (!success) {
        const currentLock = await getEditLock(input.leadId);
        throw new TRPCError({
          code: "CONFLICT",
          message: currentLock
            ? `Lead is being edited by ${currentLock.user?.name || "another user"}`
            : "Failed to acquire lock",
        });
      }
      return { success: true };
    }),
  // Collaborative Editing: Release edit lock
  releaseEditLock: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const { releaseEditLock } = await import("./db");
      await releaseEditLock(input.leadId, ctx.user.id);
      return { success: true };
    }),
  // Collaborative Editing: Get current edit lock
  getEditLock: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(async ({ input }) => {
      const { getEditLock } = await import("./db");
      const lock = await getEditLock(input.leadId);
      return lock
        ? {
            id: lock.id,
            leadId: lock.leadId,
            userId: lock.userId,
            userName: lock.user?.name || "Unknown",
            userEmail: lock.user?.email,
            lockedAt: lock.lockedAt,
            expiresAt: lock.expiresAt,
          }
        : null;
    }),
  // Collaborative Editing: Update lock heartbeat (keep-alive)
  updateLockHeartbeat: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const { updateLockHeartbeat } = await import("./db");
      await updateLockHeartbeat(input.leadId, ctx.user.id);
      return { success: true };
    }),
  // Collaborative Editing: Get lead change history
  getChangeHistory: protectedProcedure
    .input(
      z.object({ leadId: z.number(), limit: z.number().optional().default(50) })
    )
    .query(async ({ input }) => {
      const { getLeadChangeHistory } = await import("./db");
      const history = await getLeadChangeHistory(input.leadId, input.limit);
      return history.map((h: any) => ({
        id: h.id,
        leadId: h.leadId,
        userId: h.userId,
        fieldName: h.fieldName,
        oldValue: h.oldValue ? JSON.parse(h.oldValue) : null,
        newValue: h.newValue ? JSON.parse(h.newValue) : null,
        changeType: h.changeType,
        metadata: h.metadata,
        version: h.version,
        changedAt: h.changedAt,
      }));
    }),
  // Collaborative Editing: Get lead assignment history
  getAssignmentHistory: protectedProcedure
    .input(
      z.object({ leadId: z.number(), limit: z.number().optional().default(50) })
    )
    .query(async ({ input }) => {
      const { getLeadAssignmentHistory } = await import("./db");
      const history = await getLeadAssignmentHistory(input.leadId, input.limit);
      return history;
    }),
  // Collaborative Editing: Get full history (changes + assignments)
  getFullHistory: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(async ({ input }) => {
      const { getLeadFullHistory } = await import("./db");
      const { changes, assignments } = await getLeadFullHistory(input.leadId);
      return {
        changes: changes.map((h: any) => ({
          id: h.id,
          leadId: h.leadId,
          userId: h.userId,
          fieldName: h.fieldName,
          oldValue: h.oldValue ? JSON.parse(h.oldValue) : null,
          newValue: h.newValue ? JSON.parse(h.newValue) : null,
          changeType: h.changeType,
          metadata: h.metadata,
          version: h.version,
          changedAt: h.changedAt,
        })),
        assignments: assignments,
      };
    }),

  // Attachment Management
  listAttachments: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(async ({ input }) => {
      const { getLeadAttachments } = await import("./db");
      return getLeadAttachments(input.leadId);
    }),

  uploadAttachment: staffOrAdminProcedure
    .input(
      z.object({
        leadId: z.number(),
        filename: z.string(),
        fileContent: z.string(),
        mimeType: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const { storagePut } = await import("./storage");
        const { createLeadAttachment } = await import("./db");

        const buffer = Buffer.from(input.fileContent, "base64");
        const fileExtension = input.filename.split(".").pop() || "pdf";
        const randomSuffix = Math.random().toString(36).substring(2, 9);
        const s3Key = `attachments/${input.leadId}/${Date.now()}-${randomSuffix}.${fileExtension}`;

        const uploadResult = await storagePut(s3Key, buffer, input.mimeType);

        const attachment = await createLeadAttachment({
          leadId: input.leadId,
          uploaderId: ctx.user.id,
          filename: input.filename,
          fileUrl: uploadResult.url,
          fileKey: s3Key,
          mimeType: input.mimeType,
          fileSize: buffer.length,
        });

        await logActivity(
          ctx.user.id,
          "uploaded_attachment",
          "lead",
          input.leadId,
          `Uploaded: ${input.filename}`
        );

        return { success: true, attachment };
      } catch (error) {
        console.error("Attachment upload error:", error);
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Failed to upload attachment: ${(error as Error).message}`,
        });
      }
    }),

  deleteAttachment: staffOrAdminProcedure
    .input(z.object({ attachmentId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      try {
        const { deleteLeadAttachment } = await import("./db");

        await deleteLeadAttachment(input.attachmentId);
        await logActivity(
          ctx.user.id,
          "deleted_attachment",
          "lead",
          0,
          `Deleted attachment: ${input.attachmentId}`
        );

        return { success: true };
      } catch (error) {
        console.error("Attachment deletion error:", error);
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Failed to delete attachment: ${(error as Error).message}`,
        });
      }
    }),
});

// ─── Customers Router ─────────────────────────────────────────────────────────
const customersRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        assignedTrainerId: z.number().optional(),
        assignedStaffId: z.number().optional(),
        search: z.string().optional(),
      })
    )
    .query(({ input }) => getCustomers(input)),
  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getCustomerById(input.id)),
  myProfile: protectedProcedure.query(({ ctx }) =>
    getCustomerByUserId(ctx.user.id)
  ),
  stats: protectedProcedure.query(() => getCustomerStats()),
  create: staffOrAdminProcedure
    .input(
      z.object({
        name: z.string().min(1, "Name is required"),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        company: z.string().optional(),
        resumeUrl: z.string().optional(),
        resumeKey: z.string().optional(),
        address: z.string().optional(),
        assignedTrainerId: z.number().optional(),
        assignedStaffId: z.number().optional(),
        notes: z.string().optional(),
        userId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createCustomer(input as any);
      await logActivity(
        ctx.user.id,
        "created_customer",
        "customer",
        0,
        `Created customer: ${input.name}`
      );
      return { success: true };
    }),
  update: staffOrAdminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
        company: z.string().optional(),
        address: z.string().optional(),
        assignedTrainerId: z.number().optional(),
        assignedStaffId: z.number().optional(),
        notes: z.string().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      await updateCustomer(id, data as any);
      await logActivity(
        ctx.user.id,
        "updated_customer",
        "customer",
        id,
        `Updated customer #${id}`
      );
      return { success: true };
    }),
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deleteCustomer(input.id);
      return { success: true };
    }),
});

// ─── Tasks Router ─────────────────────────────────────────────────────────────
const tasksRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        assignedToId: z.number().optional(),
        status: z.string().optional(),
        leadId: z.number().optional(),
      })
    )
    .query(({ input }) => getTasks(input)),
  myTasks: protectedProcedure.query(({ ctx }) =>
    getTasks({ assignedToId: ctx.user.id })
  ),
  create: protectedProcedure
    .input(
      z.object({
        title: z.string(),
        description: z.string().optional(),
        assignedToId: z.number().optional(),
        relatedLeadId: z.number().optional(),
        relatedCustomerId: z.number().optional(),
        priority: z.enum(["low", "medium", "high"]).optional(),
        dueDate: z.date().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createTask({ ...input, createdById: ctx.user.id } as any);
      await logActivity(
        ctx.user.id,
        "created_task",
        "task",
        0,
        `Created task: ${input.title}`
      );
      return { success: true };
    }),
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        status: z
          .enum(["pending", "in_progress", "completed", "cancelled"])
          .optional(),
        priority: z.enum(["low", "medium", "high"]).optional(),
        dueDate: z.date().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      const updateData: any = { ...data };
      if (data.status === "completed") updateData.completedAt = new Date();
      await updateTask(id, updateData);
      return { success: true };
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteTask(input.id);
      return { success: true };
    }),
});

// ─── Meetings Router ──────────────────────────────────────────────────────────
const meetingsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        organizerId: z.number().optional(),
        relatedCustomerId: z.number().optional(),
        status: z.string().optional(),
      })
    )
    .query(({ input }) => getMeetings(input)),
  myMeetings: protectedProcedure.query(({ ctx }) =>
    getMeetings({ organizerId: ctx.user.id })
  ),
  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getMeetingById(input.id)),
  attendees: protectedProcedure
    .input(z.object({ meetingId: z.number() }))
    .query(({ input }) => getMeetingAttendees(input.meetingId)),
  create: protectedProcedure
    .input(
      z.object({
        title: z.string(),
        description: z.string().optional(),
        relatedLeadId: z.number().optional(),
        relatedCustomerId: z.number().optional(),
        // Accept both formats: scheduledAt+duration OR startTime+endTime
        scheduledAt: z.date().optional(),
        duration: z.number().optional(),
        startTime: z.date().optional(),
        endTime: z.date().optional(),
        meetingType: z
          .enum(["zoom", "google_meet", "in_person", "phone"])
          .optional(),
        zoomMeetingId: z.string().optional(),
        zoomJoinUrl: z.string().optional(),
        hostId: z.number().optional(),
        notes: z.string().optional(),
        attendeeIds: z.array(z.number()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { attendeeIds, scheduledAt, duration, hostId, ...rest } = input;
      // Compute startTime/endTime from scheduledAt+duration if provided
      const startTime = rest.startTime ?? scheduledAt ?? new Date();
      const durationMs = (duration ?? 60) * 60 * 1000;
      const endTime =
        rest.endTime ?? new Date(startTime.getTime() + durationMs);
      const meetingData = {
        ...rest,
        startTime,
        endTime,
        organizerId: hostId ?? ctx.user.id,
      };
      const result = await createMeeting(meetingData as any);
      if (attendeeIds?.length) {
        const insertedId = (result as any).insertId;
        for (const uid of attendeeIds) {
          await addMeetingAttendee(insertedId, uid);
        }
      }
      await logActivity(
        ctx.user.id,
        "created_meeting",
        "meeting",
        0,
        `Created meeting: ${input.title}`
      );
      return { success: true };
    }),
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        scheduledAt: z.date().optional(),
        duration: z.number().optional(),
        startTime: z.date().optional(),
        endTime: z.date().optional(),
        status: z
          .enum(["scheduled", "in_progress", "completed", "cancelled"])
          .optional(),
        zoomMeetingId: z.string().optional(),
        zoomJoinUrl: z.string().optional(),
        zoomStartUrl: z.string().optional(),
        googleEventId: z.string().optional(),
        calendarSynced: z.boolean().optional(),
        hostId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, scheduledAt, duration, hostId, ...rest } = input;
      const data: any = { ...rest };
      if (scheduledAt) {
        data.startTime = scheduledAt;
        data.endTime = new Date(
          scheduledAt.getTime() + (duration ?? 60) * 60 * 1000
        );
      }
      if (hostId) data.organizerId = hostId;
      await updateMeeting(id, data);
      return { success: true };
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deleteMeeting(input.id);
      return { success: true };
    }),
  createZoomMeeting: protectedProcedure
    .input(
      z.object({
        title: z.string(),
        startTime: z.date(),
        duration: z.number(),
        autoRecording: z.enum(["none", "local", "cloud"]).default("cloud"),
        password: z.string().optional(),
        waitingRoom: z.boolean().default(true),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const { createZoomMeeting } = await import("./zoomApi");
        const result = await createZoomMeeting(ctx.user.id, input);
        return { success: true, data: result };
      } catch (error) {
        console.error("Failed to create Zoom meeting:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create Zoom meeting",
        });
      }
    }),
  getZoomRecording: protectedProcedure
    .input(z.object({ meetingId: z.string() }))
    .query(async ({ input }) => {
      try {
        const { getZoomRecording } = await import("./zoomApi");
        const result = await getZoomRecording(input.meetingId);
        return result;
      } catch (error) {
        console.error("Failed to get Zoom recording:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get Zoom recording",
        });
      }
    }),
});

// ─── Training Sessions Router ─────────────────────────────────────────────────
const trainingSessionsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        trainerId: z.number().optional(),
        customerId: z.number().optional(),
      })
    )
    .query(({ input }) => getTrainingSessions(input)),
  mySessions: trainerOrAdminProcedure.query(({ ctx }) =>
    getTrainingSessions({ trainerId: ctx.user.id })
  ),
  create: trainerOrAdminProcedure
    .input(
      z.object({
        title: z.string(),
        description: z.string().optional(),
        customerId: z.number(),
        meetingId: z.number().optional(),
        scheduledAt: z.date(),
        duration: z.number().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createTrainingSession({ ...input, trainerId: ctx.user.id } as any);
      await logActivity(
        ctx.user.id,
        "created_training_session",
        "training_session",
        0,
        `Created session: ${input.title}`
      );
      return { success: true };
    }),
  update: trainerOrAdminProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateTrainingSession(id, data as any);
      return { success: true };
    }),
  delete: trainerOrAdminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteTrainingSession(input.id);
      return { success: true };
    }),
});

// ─── Invoices Router ──────────────────────────────────────────────────────────
const invoicesRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        customerId: z.number().optional(),
        status: z.string().optional(),
      })
    )
    .query(({ input }) => getInvoices(input)),
  myInvoices: protectedProcedure.query(async ({ ctx }) => {
    const customer = await getCustomerByUserId(ctx.user.id);
    if (!customer) return [];
    return getInvoices({ customerId: customer.id });
  }),
  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getInvoiceById(input.id)),
  revenueStats: protectedProcedure.query(() => getRevenueStats()),
  create: staffOrAdminProcedure
    .input(
      z.object({
        customerId: z.number(),
        amount: z.string(),
        tax: z.string().optional(),
        total: z.string(),
        description: z.string().optional(),
        dueDate: z.date().optional(),
        lineItems: z.any().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const invoiceNumber = `INV-${Date.now()}`;
      await createInvoice({
        ...input,
        invoiceNumber,
        createdById: ctx.user.id,
      } as any);
      await logActivity(
        ctx.user.id,
        "created_invoice",
        "invoice",
        0,
        `Created invoice for customer #${input.customerId}`
      );
      return { success: true };
    }),
  update: staffOrAdminProcedure
    .input(
      z.object({
        id: z.number(),
        status: z
          .enum(["draft", "sent", "paid", "overdue", "cancelled"])
          .optional(),
        dueDate: z.date().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      const updateData: any = { ...data };
      if (data.status === "paid") updateData.paidAt = new Date();
      await updateInvoice(id, updateData);
      await logActivity(
        ctx.user.id,
        "updated_invoice",
        "invoice",
        id,
        `Updated invoice #${id} status to ${data.status}`
      );
      return { success: true };
    }),
});

// ─── Payments Router ──────────────────────────────────────────────────────────
const paymentsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        customerId: z.number().optional(),
        invoiceId: z.number().optional(),
      })
    )
    .query(({ input }) => getPayments(input)),
  myPayments: protectedProcedure.query(async ({ ctx }) => {
    const customer = await getCustomerByUserId(ctx.user.id);
    if (!customer) return [];
    return getPayments({ customerId: customer.id });
  }),
  create: protectedProcedure
    .input(
      z.object({
        invoiceId: z.number(),
        customerId: z.number(),
        amount: z.string(),
        method: z.enum(["card", "ach", "bank_transfer", "cash", "other"]),
        stripePaymentIntentId: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createPayment({ ...input, status: "pending" } as any);
      await logActivity(
        ctx.user.id,
        "created_payment",
        "payment",
        0,
        `Payment for invoice #${input.invoiceId}`
      );
      return { success: true };
    }),
  updateStatus: staffOrAdminProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum([
          "pending",
          "processing",
          "completed",
          "failed",
          "refunded",
        ]),
      })
    )
    .mutation(async ({ input }) => {
      const updateData: any = { status: input.status };
      if (input.status === "completed") updateData.paidAt = new Date();
      await updatePayment(input.id, updateData);
      return { success: true };
    }),
  createCheckout: protectedProcedure
    .input(
      z.object({
        invoiceId: z.number(),
        paymentMethod: z.enum(["card", "ach"]),
        origin: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
        apiVersion: "2026-02-25.clover",
      });
      const invoiceRow = await getInvoiceById(input.invoiceId);
      if (!invoiceRow)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Invoice not found",
        });
      const invoice = invoiceRow.invoice;
      const customer = await getCustomerByUserId(ctx.user.id);
      const amountCents = Math.round(Number(invoice.total) * 100);
      const paymentMethodTypes: any[] =
        input.paymentMethod === "ach" ? ["us_bank_account"] : ["card"];
      const session = await stripe.checkout.sessions.create({
        payment_method_types: paymentMethodTypes,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: `Invoice ${invoice.invoiceNumber}` },
              unit_amount: amountCents,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${input.origin}/customer/payments?payment=success`,
        cancel_url: `${input.origin}/customer/payments?payment=cancelled`,
        customer_email: ctx.user.email ?? undefined,
        client_reference_id: ctx.user.id.toString(),
        metadata: {
          user_id: ctx.user.id.toString(),
          customer_id: customer?.id?.toString() ?? "",
          invoice_id: input.invoiceId.toString(),
        },
      });
      return { url: session.url };
    }),
});

// ─── Activity Logs Router ─────────────────────────────────────────────────────
const activityLogsRouter = router({
  list: adminProcedure
    .input(
      z.object({
        userId: z.number().optional(),
        entityType: z.string().optional(),
        limit: z.number().optional(),
      })
    )
    .query(({ input }) => getActivityLogs(input)),
  myActivity: protectedProcedure.query(({ ctx }) =>
    getActivityLogs({ userId: ctx.user.id, limit: 20 })
  ),
});

// ─── Notifications Router ─────────────────────────────────────────────────────
const notificationsRouter = router({
  list: protectedProcedure.query(({ ctx }) => getNotifications(ctx.user.id)),
  markRead: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => markNotificationRead(input.id)),
  markAllRead: protectedProcedure.mutation(({ ctx }) =>
    markAllNotificationsRead(ctx.user.id)
  ),
  create: adminProcedure
    .input(
      z.object({
        userId: z.number(),
        title: z.string(),
        message: z.string(),
        type: z.enum(["info", "success", "warning", "error"]).optional(),
      })
    )
    .mutation(({ input }) => createNotification(input as any)),
});

// ─── Call Logs Router ─────────────────────────────────────────────────────────
const callLogsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        userId: z.number().optional(),
        customerId: z.number().optional(),
      })
    )
    .query(({ input }) => getCallLogs(input)),
  create: protectedProcedure
    .input(
      z.object({
        customerId: z.number().optional(),
        leadId: z.number().optional(),
        direction: z
          .enum(["inbound", "outbound"])
          .optional()
          .default("outbound"),
        status: z
          .enum(["completed", "missed", "voicemail", "failed"])
          .optional(),
        duration: z.number().optional(),
        phoneNumber: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createCallLog({ ...input, userId: ctx.user.id } as any);
      return { success: true };
    }),
});

// ─── Calendar Router ──────────────────────────────────────────────────────────
const calendarRouter = router({
  events: protectedProcedure.query(({ ctx }) => getCalendarEvents(ctx.user.id)),
  syncEvent: protectedProcedure
    .input(
      z.object({
        googleEventId: z.string().optional(),
        title: z.string(),
        description: z.string().optional(),
        startTime: z.date(),
        endTime: z.date(),
        location: z.string().optional(),
        meetingId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await upsertCalendarEvent({
        ...input,
        userId: ctx.user.id,
        syncStatus: "synced",
        lastSyncedAt: new Date(),
      } as any);
      return { success: true };
    }),
  connectGoogle: protectedProcedure
    .input(
      z.object({
        accessToken: z.string(),
        refreshToken: z.string().optional(),
        calendarId: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { updateUser } = await import("./db");
      await updateUser(ctx.user.id, {
        googleAccessToken: input.accessToken,
        googleRefreshToken: input.refreshToken,
        googleCalendarId: input.calendarId,
      });
      return { success: true };
    }),
});

// ─── Dashboard Router ─────────────────────────────────────────────────────────
const dashboardRouter = router({
  adminStats: adminProcedure.query(async () => {
    const [leadsStats, customerStats, revenueStats] = await Promise.all([
      getLeadsStats(),
      getCustomerStats(),
      getRevenueStats(),
    ]);
    return { leadsStats, customerStats, revenueStats };
  }),
  recentLeads: protectedProcedure.query(() => getLeads({ status: "open" })),
  recentActivity: adminProcedure.query(() => getActivityLogs({ limit: 20 })),
});

// ─── Lead Field Definitions Router ──────────────────────────────────────────
const leadFieldsRouter = router({
  list: protectedProcedure
    .input(z.object({ activeOnly: z.boolean().optional() }))
    .query(({ input }) => getLeadFieldDefinitions(input.activeOnly)),
  getById: adminProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getLeadFieldDefinitionById(input.id)),
  create: adminProcedure
    .input(
      z.object({
        name: z.string(),
        label: z.string(),
        fieldType: z.enum([
          "text",
          "number",
          "date",
          "dropdown",
          "file",
          "textarea",
        ]),
        options: z.array(z.string()).optional(),
        isRequired: z.boolean().optional(),
        sortOrder: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createLeadFieldDefinition({
        ...input,
        options: input.options ?? null,
        isRequired: input.isRequired ?? false,
        sortOrder: input.sortOrder ?? 0,
      } as any);
      await logActivity(
        ctx.user.id,
        "created_lead_field",
        "lead_field",
        0,
        `Created custom field: ${input.label}`
      );
      return { success: true };
    }),
  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        label: z.string().optional(),
        fieldType: z
          .enum(["text", "number", "date", "dropdown", "file", "textarea"])
          .optional(),
        options: z.array(z.string()).optional(),
        isRequired: z.boolean().optional(),
        isActive: z.boolean().optional(),
        sortOrder: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      await updateLeadFieldDefinition(id, data as any);
      await logActivity(
        ctx.user.id,
        "updated_lead_field",
        "lead_field",
        id,
        `Updated custom field #${id}`
      );
      return { success: true };
    }),
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deleteLeadFieldDefinition(input.id);
      await logActivity(
        ctx.user.id,
        "deleted_lead_field",
        "lead_field",
        input.id,
        `Deleted custom field #${input.id}`
      );
      return { success: true };
    }),
});

// ─── Lead Tabs Router ─────────────────────────────────────────────────────────
const leadTabsRouter = router({
  list: protectedProcedure.query(() => getLeadTabs()),
  upsert: adminProcedure
    .input(
      z.object({
        id: z.number().optional(),
        label: z.string(),
        icon: z.string().default("file"),
        sortOrder: z.number().default(0),
        isActive: z.boolean().default(true),
        visibleToRoles: z
          .array(z.string())
          .default(["admin", "staff", "trainer", "customer"]),
      })
    )
    .mutation(async ({ input }) => {
      await upsertLeadTab(input);
      return { success: true };
    }),
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteLeadTab(input.id);
      return { success: true };
    }),
  reorder: adminProcedure
    .input(z.array(z.object({ id: z.number(), sortOrder: z.number() })))
    .mutation(async ({ input }) => {
      for (const { id, sortOrder } of input) {
        await upsertLeadTab({
          id,
          label: "",
          icon: "file",
          sortOrder,
          isActive: true,
          visibleToRoles: [],
        });
      }
      return { success: true };
    }),
});

// ─── Lead Notes Router ────────────────────────────────────────────────────────
const leadNotesRouter = router({
  list: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(async ({ input, ctx }) => {
      const notes = await getLeadNotes(input.leadId);
      // Mark all as seen for current user
      for (const note of notes) {
        await markNoteSeen(note.id, ctx.user.id);
      }
      return notes;
    }),
  create: protectedProcedure
    .input(
      z.object({
        leadId: z.number(),
        content: z.string(),
        mentionedUserIds: z.array(z.number()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const result = await createLeadNote({
        leadId: input.leadId,
        authorId: ctx.user.id,
        content: input.content,
      });
      if (!result?.id) return { success: true };
      const noteId = result.id;
      // Get all users who should receive this note (all active users for now)
      const allUsers = await getAllUsers();
      const allUserIds = allUsers
        .map(u => u.id)
        .filter(id => id !== ctx.user.id);
      await deliverNoteToUsers(noteId, allUserIds);
      // Handle @mentions
      if (input.mentionedUserIds && input.mentionedUserIds.length > 0) {
        await createNoteMentions(noteId, input.mentionedUserIds);
        // Create notifications for mentioned users
        for (const userId of input.mentionedUserIds) {
          await createNotification({
            userId,
            title: "You were mentioned in a note",
            message: `${ctx.user.name} mentioned you in a note for lead #${input.leadId}`,
            type: "info",
          });
        }
      }
      await logActivity(
        ctx.user.id,
        "added_note",
        "lead",
        input.leadId,
        `Added note to lead #${input.leadId}`
      );
      return { success: true, noteId };
    }),
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        content: z.string(),
        isViewed: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await updateLeadNote(input.id, input.content);
      if (input.isViewed !== undefined) {
        await markNoteSeen(input.id, ctx.user.id);
      }
      return { success: true };
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deleteLeadNote(input.id);
      return { success: true };
    }),
  getReadStatus: protectedProcedure
    .input(z.object({ noteId: z.number() }))
    .query(({ input }) => getNoteReadStatus(input.noteId)),
  getReadStatusWithAccess: protectedProcedure
    .input(z.object({ noteId: z.number() }))
    .query(({ input, ctx }) =>
      getNoteReadStatusWithAccess(input.noteId, ctx.user.id, ctx.user.role)
    ),
  markSeen: protectedProcedure
    .input(z.object({ noteId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await markNoteSeen(input.noteId, ctx.user.id);
      return { success: true };
    }),
});

// ─── Lead Attachments Router ──────────────────────────────────────────────────
const leadAttachmentsRouter = router({
  list: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(({ input }) => getLeadAttachments(input.leadId)),
  create: protectedProcedure
    .input(
      z.object({
        leadId: z.number(),
        filename: z.string(),
        fileUrl: z.string(),
        fileKey: z.string(),
        mimeType: z.string().default("application/octet-stream"),
        fileSize: z.number().default(0),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createLeadAttachment({ ...input, uploaderId: ctx.user.id });
      await logActivity(
        ctx.user.id,
        "uploaded_attachment",
        "lead",
        input.leadId,
        `Uploaded file: ${input.filename}`
      );
      return { success: true };
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deleteLeadAttachment(input.id);
      return { success: true };
    }),
  getUploadUrl: protectedProcedure
    .input(
      z.object({
        filename: z.string(),
        mimeType: z.string(),
        leadId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Return a tRPC upload endpoint — actual upload goes through S3 via server
      return {
        uploadEndpoint: `/api/upload/lead-attachment?leadId=${input.leadId}`,
      };
    }),
});

// ─── Lead Reminders Router ────────────────────────────────────────────────────
const leadRemindersRouter = router({
  list: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(({ input }) => getLeadReminders(input.leadId)),
  create: protectedProcedure
    .input(
      z.object({
        leadId: z.number(),
        title: z.string(),
        description: z.string().optional(),
        dueAt: z.date(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await createLeadReminder({ ...input, createdBy: ctx.user.id });
      await logActivity(
        ctx.user.id,
        "created_reminder",
        "lead",
        input.leadId,
        `Created reminder: ${input.title}`
      );
      return { success: true };
    }),
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        dueAt: z.date().optional(),
        isCompleted: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateLeadReminder(id, data);
      return { success: true };
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteLeadReminder(input.id);
      return { success: true };
    }),
});

// ─── Subscriptions Router ───────────────────────────────────────────────────
const subscriptionsRouter = router({
  list: adminProcedure
    .input(z.object({ customerId: z.number().optional() }))
    .query(({ input }) => getSubscriptions(input.customerId)),
  getById: adminProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getSubscriptionById(input.id)),
  create: adminProcedure
    .input(
      z.object({
        customerId: z.number(),
        title: z.string(),
        totalAmount: z.number(),
        monthlyAmount: z.number(),
        durationMonths: z.number().default(12),
        startDate: z.date(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const paidAmount = 0;
      const remainingBalance = input.totalAmount;
      const nextDueDate = new Date(input.startDate);
      nextDueDate.setMonth(nextDueDate.getMonth() + 1);
      await createSubscription({
        ...input,
        paidAmount,
        remainingBalance,
        nextDueDate,
        status: "active",
      });
      await logActivity(
        ctx.user.id,
        "created_subscription",
        "customer",
        input.customerId,
        `Created subscription: ${input.title}`
      );
      return { success: true };
    }),
  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        totalAmount: z.number().optional(),
        monthlyAmount: z.number().optional(),
        durationMonths: z.number().optional(),
        status: z
          .enum(["active", "paused", "cancelled", "completed"])
          .optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      await updateSubscription(id, data);
      return { success: true };
    }),
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteSubscription(input.id);
      return { success: true };
    }),
  invoices: adminProcedure
    .input(
      z.object({
        subscriptionId: z.number().optional(),
        customerId: z.number().optional(),
      })
    )
    .query(({ input }) =>
      getSubscriptionInvoices(input.subscriptionId, input.customerId)
    ),
  createInvoice: adminProcedure
    .input(
      z.object({
        subscriptionId: z.number(),
        customerId: z.number(),
        amount: z.number(),
        dueDate: z.date(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      await createSubscriptionInvoice({ ...input, status: "pending" });
      return { success: true };
    }),
  updateInvoice: adminProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["pending", "paid", "overdue", "cancelled"]).optional(),
        paidAt: z.date().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateSubscriptionInvoice(id, data);
      return { success: true };
    }),
  recordPayment: adminProcedure
    .input(
      z.object({
        subscriptionId: z.number(),
        amountCents: z.number(),
        invoiceId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await recordSubscriptionPayment(
        input.subscriptionId,
        input.amountCents,
        input.invoiceId
      );
      await logActivity(
        ctx.user.id,
        "recorded_payment",
        "subscription",
        input.subscriptionId,
        `Recorded payment of ${input.amountCents / 100} for subscription #${input.subscriptionId}`
      );
      return { success: true };
    }),
});

// ─── Reports Router ───────────────────────────────────────────────────────────
const reportsRouter = router({
  recruiterPerformance: adminProcedure
    .input(
      z.object({
        fromDate: z.date().optional(),
        toDate: z.date().optional(),
        recruiterId: z.number().optional(),
      })
    )
    .query(({ input }) =>
      getRecruiterPerformanceReport(
        input.fromDate,
        input.toDate,
        input.recruiterId
      )
    ),
  conversionReport: adminProcedure
    .input(
      z.object({
        fromDate: z.date().optional(),
        toDate: z.date().optional(),
        recruiterId: z.number().optional(),
      })
    )
    .query(({ input }) =>
      getConversionReport(input.fromDate, input.toDate, input.recruiterId)
    ),
  monthlyRevenue: adminProcedure
    .input(z.object({ year: z.number(), month: z.number() }))
    .query(({ input }) => getMonthlyRevenueReport(input.year, input.month)),
  revenueForecast: adminProcedure.query(() => getRevenueForecast()),
  financialDashboard: adminProcedure.query(() => getFinancialDashboardStats()),
});

// ─── Lead Activity Panel Router ───────────────────────────────────────────────
const leadActivityRouter = router({
  timeline: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(({ input }) => getLeadActivityTimeline(input.leadId)),
});

const analyticsRouter = router({
  getResumeParsingAnalytics: adminProcedure.query(async () => {
    return getResumeParsingAnalytics();
  }),
  logResumeParsing: protectedProcedure
    .input(
      z.object({
        fileName: z.string(),
        fileSize: z.number(),
        fileType: z.string(),
        parsingStatus: z.enum(["success", "partial", "failed"]),
        fieldsExtracted: z.record(z.boolean()).optional(),
        extractionAccuracy: z.number(),
        errorMessage: z.string().optional(),
        parsingDuration: z.number(),
        leadId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return logResumeParsing({
        fileName: input.fileName,
        fileSize: input.fileSize,
        fileType: input.fileType,
        parsingStatus: input.parsingStatus as any,
        fieldsExtracted:
          (input.fieldsExtracted as Record<string, boolean>) || undefined,
        extractionAccuracy: input.extractionAccuracy as any,
        errorMessage: input.errorMessage,
        parsingDuration: input.parsingDuration,
        userId: ctx.user.id,
        leadId: input.leadId,
      });
    }),
});

// ─── Multi-Department Pipeline Router ────────────────────────────────────────
const pipelineRouter = router({
  // Candidate Journey
  createJourney: protectedProcedure
    .input(
      z.object({
        candidateId: z.number(),
        department: z.enum(["recruitment", "training", "marketing"]),
        stage: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const journey = await createCandidateJourney({
        candidateId: input.candidateId,
        department: input.department,
        stage: input.stage,
        assignedToId: ctx.user.id,
      });
      await logDepartmentActivity({
        candidateJourneyId: (journey as any).insertId || 0,
        department: input.department,
        agentId: ctx.user.id,
        action: "journey_created",
        details: `Started ${input.department} journey at stage: ${input.stage}`,
      });
      return { success: true };
    }),

  getJourney: protectedProcedure
    .input(z.object({ candidateId: z.number() }))
    .query(async ({ input }) => {
      return getCandidateJourneyByCandidate(input.candidateId);
    }),

  updateStage: protectedProcedure
    .input(
      z.object({
        journeyId: z.number(),
        stage: z.string(),
        backoutReasonId: z.number().optional(),
        backoutNotes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const journey = await getCandidateJourneyById(input.journeyId);
      if (!journey) throw new TRPCError({ code: "NOT_FOUND" });

      await updateCandidateJourney(input.journeyId, {
        stage: input.stage,
        stageExitedAt: new Date(),
        backoutReasonId: input.backoutReasonId,
        backoutNotes: input.backoutNotes,
      });

      await logDepartmentActivity({
        candidateJourneyId: input.journeyId,
        department: journey.department,
        agentId: ctx.user.id,
        action: "stage_updated",
        details: `Stage updated to: ${input.stage}`,
      });

      return { success: true };
    }),

  // Recruitment Activities
  logRecruitmentActivity: protectedProcedure
    .input(
      z.object({
        candidateJourneyId: z.number(),
        activityType: z.enum([
          "pitch",
          "interested",
          "not_interested",
          "no_answer",
          "agreement_sent",
          "agreement_signed",
          "onboarded",
        ]),
        duration: z.number().optional(),
        notes: z.string().optional(),
        callRecordingUrl: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await logRecruitmentActivity({
        candidateJourneyId: input.candidateJourneyId,
        agentId: ctx.user.id,
        activityType: input.activityType,
        duration: input.duration,
        notes: input.notes,
        callRecordingUrl: input.callRecordingUrl,
      });
      return { success: true };
    }),

  getRecruitmentActivities: protectedProcedure
    .input(z.object({ candidateJourneyId: z.number() }))
    .query(async ({ input }) => {
      return getRecruitmentActivities(input.candidateJourneyId);
    }),

  // Training Activities
  logTrainingActivity: protectedProcedure
    .input(
      z.object({
        candidateJourneyId: z.number(),
        sessionType: z.enum([
          "orientation",
          "classroom",
          "hands_on",
          "assessment",
          "placement_prep",
        ]),
        duration: z.number().optional(),
        completionStatus: z.enum([
          "pending",
          "in_progress",
          "completed",
          "failed",
        ]),
        score: z.number().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await logTrainingActivity({
        candidateJourneyId: input.candidateJourneyId,
        trainerId: ctx.user.id,
        sessionType: input.sessionType,
        duration: input.duration,
        completionStatus: input.completionStatus,
        score: input.score
          ? (new Decimal(input.score).toString() as any)
          : undefined,
        notes: input.notes,
      });
      return { success: true };
    }),

  getTrainingActivities: protectedProcedure
    .input(z.object({ candidateJourneyId: z.number() }))
    .query(async ({ input }) => {
      return getTrainingActivities(input.candidateJourneyId);
    }),

  // Marketing Activities
  logMarketingActivity: protectedProcedure
    .input(
      z.object({
        candidateJourneyId: z.number(),
        shift: z.enum(["day", "night"]),
        activityType: z.enum([
          "screening",
          "interview",
          "client_meeting",
          "placement_offer",
          "placement_confirmed",
          "placement_failed",
        ]),
        duration: z.number().optional(),
        clientName: z.string().optional(),
        jobTitle: z.string().optional(),
        salary: z.number().optional(),
        outcome: z.enum(["pending", "success", "rejected", "withdrawn"]),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await logMarketingActivity({
        candidateJourneyId: input.candidateJourneyId,
        agentId: ctx.user.id,
        shift: input.shift,
        activityType: input.activityType,
        duration: input.duration,
        clientName: input.clientName,
        jobTitle: input.jobTitle,
        salary: input.salary
          ? (new Decimal(input.salary).toString() as any)
          : undefined,
        outcome: input.outcome,
        notes: input.notes,
      });
      return { success: true };
    }),

  getMarketingActivities: protectedProcedure
    .input(z.object({ candidateJourneyId: z.number() }))
    .query(async ({ input }) => {
      return getMarketingActivities(input.candidateJourneyId);
    }),

  // Metrics
  getRecruitmentMetrics: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        agentId: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      return getRecruitmentMetrics(
        input.startDate,
        input.endDate,
        input.agentId
      );
    }),

  getTrainingMetrics: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        trainerId: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      return getTrainingMetrics(
        input.startDate,
        input.endDate,
        input.trainerId
      );
    }),

  getMarketingMetrics: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        shift: z.enum(["day", "night"]).optional(),
        agentId: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      return getMarketingMetrics(
        input.startDate,
        input.endDate,
        input.shift,
        input.agentId
      );
    }),

  getCandidateTimeline: protectedProcedure
    .input(z.object({ candidateId: z.number() }))
    .query(async ({ input }) => {
      return getCandidateJourneyTimeline(input.candidateId);
    }),
});

// ─── Workflow Management Router ─────────────────────────────────────────────
const workflowRouter = router({
  getCategories: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    return db.select().from(categories).orderBy(asc(categories.position));
  }),
  getStatuses: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    return db.select().from(statuses).orderBy(asc(statuses.position));
  }),
  getBackoutReasons: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    return db
      .select()
      .from(backoutReasons)
      .orderBy(asc(backoutReasons.position));
  }),
  getStatusesByCategory: protectedProcedure
    .input(z.object({ categoryId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db
        .select()
        .from(statuses)
        .where(eq(statuses.categoryId, input.categoryId))
        .orderBy(asc(statuses.position));
    }),
  getCategoriesWithStatuses: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const cats = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.position));
    return Promise.all(
      cats.map(async (cat: any) => ({
        ...cat,
        statuses: await db
          .select()
          .from(statuses)
          .where(eq(statuses.categoryId, cat.id))
          .orderBy(asc(statuses.position)),
      }))
    );
  }),
  createCategory: adminProcedure
    .input(z.object({ name: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const maxPos = await db
        .select({ max: sql`MAX(\`position\`)` })
        .from(categories);
      const position = ((maxPos[0]?.max as number) ?? 0) + 1;
      return db.insert(categories).values({ name: input.name, position });
    }),
  updateCategory: adminProcedure
    .input(z.object({ id: z.number(), name: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db
        .update(categories)
        .set({ name: input.name })
        .where(eq(categories.id, input.id));
    }),
  deleteCategory: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check for leads using this category
      const leadsCount = await getLeadsCountByCategory(input.id);
      if (leadsCount > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Cannot delete category with ${leadsCount} active lead${leadsCount !== 1 ? "s" : ""}`,
        });
      }

      return db.delete(categories).where(eq(categories.id, input.id));
    }),
  createStatus: adminProcedure
    .input(
      z.object({
        name: z.string().min(1),
        categoryId: z.number(),
        color: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const maxPos = await db
        .select({ max: sql`MAX(\`position\`)` })
        .from(statuses);
      const position = ((maxPos[0]?.max as number) ?? 0) + 1;
      return db
        .insert(statuses)
        .values({
          name: input.name,
          categoryId: input.categoryId,
          color: input.color || "#3B82F6",
          position,
        });
    }),
  updateStatus: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1),
        color: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const updateSet: any = { name: input.name };
      if (input.color) updateSet.color = input.color;
      return db
        .update(statuses)
        .set(updateSet)
        .where(eq(statuses.id, input.id));
    }),
  deleteStatus: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check for leads using this status
      const leadsCount = await getLeadsCountByStatus(input.id);
      if (leadsCount > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Cannot delete status with ${leadsCount} active lead${leadsCount !== 1 ? "s" : ""}`,
        });
      }

      return db.delete(statuses).where(eq(statuses.id, input.id));
    }),
  createReason: adminProcedure
    .input(z.object({ name: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const maxPos = await db
        .select({ max: sql`MAX(\`position\`)` })
        .from(backoutReasons);
      const position = ((maxPos[0]?.max as number) ?? 0) + 1;
      return db.insert(backoutReasons).values({ name: input.name, position });
    }),
  updateReason: adminProcedure
    .input(z.object({ id: z.number(), name: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db
        .update(backoutReasons)
        .set({ name: input.name })
        .where(eq(backoutReasons.id, input.id));
    }),
  deleteReason: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check for leads using this backout reason
      const leadsCount = await getLeadsCountByBackoutReason(input.id);
      if (leadsCount > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Cannot delete reason with ${leadsCount} active lead${leadsCount !== 1 ? "s" : ""}`,
        });
      }

      return db.delete(backoutReasons).where(eq(backoutReasons.id, input.id));
    }),
  updateCategoryPosition: adminProcedure
    .input(z.object({ id: z.number(), position: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db
        .update(categories)
        .set({ position: input.position })
        .where(eq(categories.id, input.id));
    }),
  updateStatusPosition: adminProcedure
    .input(z.object({ id: z.number(), position: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db
        .update(statuses)
        .set({ position: input.position })
        .where(eq(statuses.id, input.id));
    }),
  updateReasonPosition: adminProcedure
    .input(z.object({ id: z.number(), position: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db
        .update(backoutReasons)
        .set({ position: input.position })
        .where(eq(backoutReasons.id, input.id));
    }),
  getTemplates: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const templates = await db
      .select()
      .from(workflowTemplates)
      .where(eq(workflowTemplates.isActive, true));
    // Parse JSON data field if it's a string
    return templates.map(t => ({
      ...t,
      data: typeof t.data === "string" ? JSON.parse(t.data) : t.data,
    }));
  }),
  applyTemplate: adminProcedure
    .input(
      z.object({
        templateId: z.number(),
        clearExisting: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const template = await db
        .select()
        .from(workflowTemplates)
        .where(eq(workflowTemplates.id, input.templateId))
        .limit(1);
      if (!template || template.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Template not found",
        });
      }

      const templateData = template[0].data as any;

      if (input.clearExisting) {
        await db.delete(statuses);
        await db.delete(categories);
        await db.delete(backoutReasons);
      }

      const categoryMap: Record<string, number> = {};
      for (const cat of templateData.categories) {
        const result = await db
          .insert(categories)
          .values({ name: cat.name, position: cat.position });
        const insertedId = (result as any).insertId || result[0];
        categoryMap[cat.name] = insertedId;
      }

      for (const status of templateData.statuses) {
        const categoryId = categoryMap[status.categoryName];
        if (categoryId) {
          await db.insert(statuses).values({
            categoryId,
            name: status.name,
            color: status.color,
            position: status.position,
          });
        }
      }

      for (const reason of templateData.backoutReasons) {
        await db.insert(backoutReasons).values({
          name: reason.name,
          position: reason.position,
        });
      }

      return { success: true, message: "Template applied successfully" };
    }),
  createTemplate: adminProcedure
    .input(
      z.object({
        name: z.string().min(1, "Template name is required"),
        description: z.string().optional(),
        data: z.object({
          categories: z.array(
            z.object({ name: z.string(), position: z.number() })
          ),
          statuses: z.array(
            z.object({
              categoryName: z.string(),
              name: z.string(),
              color: z.string(),
              position: z.number(),
            })
          ),
          backoutReasons: z.array(
            z.object({ name: z.string(), position: z.number() })
          ),
        }),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check if template name already exists
      const existing = await db
        .select()
        .from(workflowTemplates)
        .where(eq(workflowTemplates.name, input.name))
        .limit(1);
      if (existing && existing.length > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Template name already exists",
        });
      }

      const result = await db.insert(workflowTemplates).values({
        name: input.name,
        description: input.description || "",
        data: JSON.stringify(input.data),
        isActive: true,
      });

      return {
        success: true,
        message: "Template created successfully",
        templateId: (result as any).insertId || result[0],
      };
    }),
  updateTemplate: adminProcedure
    .input(
      z.object({
        templateId: z.number(),
        name: z.string().min(1, "Template name is required"),
        description: z.string().optional(),
        data: z.object({
          categories: z.array(
            z.object({ name: z.string(), position: z.number() })
          ),
          statuses: z.array(
            z.object({
              categoryName: z.string(),
              name: z.string(),
              color: z.string(),
              position: z.number(),
            })
          ),
          backoutReasons: z.array(
            z.object({ name: z.string(), position: z.number() })
          ),
        }),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check if template exists
      const template = await db
        .select()
        .from(workflowTemplates)
        .where(eq(workflowTemplates.id, input.templateId))
        .limit(1);
      if (!template || template.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Template not found",
        });
      }

      // Check if new name already exists (excluding current template)
      const existing = await db
        .select()
        .from(workflowTemplates)
        .where(
          and(
            eq(workflowTemplates.name, input.name),
            ne(workflowTemplates.id, input.templateId)
          )
        )
        .limit(1);
      if (existing && existing.length > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Template name already exists",
        });
      }

      await db
        .update(workflowTemplates)
        .set({
          name: input.name,
          description: input.description || "",
          data: JSON.stringify(input.data),
        })
        .where(eq(workflowTemplates.id, input.templateId));

      return { success: true, message: "Template updated successfully" };
    }),
  deleteTemplate: adminProcedure
    .input(z.object({ templateId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check if template exists
      const template = await db
        .select()
        .from(workflowTemplates)
        .where(eq(workflowTemplates.id, input.templateId))
        .limit(1);
      if (!template || template.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Template not found",
        });
      }

      // Prevent deletion of preset templates (id 1, 2, 3)
      if (input.templateId <= 3) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot delete preset templates",
        });
      }

      await db
        .delete(workflowTemplates)
        .where(eq(workflowTemplates.id, input.templateId));

      return { success: true, message: "Template deleted successfully" };
    }),
  createBackoutReason: adminProcedure
    .input(z.object({ name: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const maxPos = await db
        .select({ max: sql`MAX(\`position\`)` })
        .from(backoutReasons);
      const position = ((maxPos[0]?.max as number) ?? 0) + 1;
      return db.insert(backoutReasons).values({ name: input.name, position });
    }),
  updateBackoutReason: adminProcedure
    .input(z.object({ id: z.number(), name: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db
        .update(backoutReasons)
        .set({ name: input.name })
        .where(eq(backoutReasons.id, input.id));
    }),
  deleteBackoutReason: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db.delete(backoutReasons).where(eq(backoutReasons.id, input.id));
    }),
});

// ─── App Router ───────────────────────────────────────────────────────────────
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
    loginWithEmailPassword: publicProcedure
      .input(
        z.object({ email: z.string().email(), password: z.string().min(6) })
      )
      .mutation(async ({ input, ctx }) => {
        try {
          const user = await loginWithEmailPassword(
            input.email,
            input.password
          );
          const sessionToken = await sdk.createSessionToken(user.openId, {
            name: user.name || "",
          });
          ctx.res.setHeader(
            "Set-Cookie",
            `${COOKIE_NAME}=${sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`
          );
          return {
            success: true,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
            },
          };
        } catch (error) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: (error as Error).message,
          });
        }
      }),
    requestPasswordReset: publicProcedure
      .input(z.object({ email: z.string().email() }))
      .mutation(async ({ input }) => {
        const result = await requestPasswordReset(input.email);
        if (result) {
          const resetUrl = `${process.env.VITE_OAUTH_PORTAL_URL}/reset-password?token=${result.token}`;
          await notifyOwner({
            title: "Password Reset Requested",
            content: `User ${input.email} requested a password reset. Reset link: ${resetUrl}`,
          });
        }
        return {
          success: true,
          message: "If the email exists, a reset link has been sent",
        };
      }),
    resetPasswordWithToken: publicProcedure
      .input(z.object({ token: z.string(), newPassword: z.string().min(6) }))
      .mutation(async ({ input }) => {
        try {
          await resetPasswordWithToken(input.token, input.newPassword);
          return { success: true, message: "Password has been reset" };
        } catch (error) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: (error as Error).message,
          });
        }
      }),
    changePassword: protectedProcedure
      .input(
        z.object({ oldPassword: z.string(), newPassword: z.string().min(6) })
      )
      .mutation(async ({ input, ctx }) => {
        try {
          await changePassword(
            ctx.user.id,
            input.oldPassword,
            input.newPassword
          );
          return { success: true, message: "Password has been changed" };
        } catch (error) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: (error as Error).message,
          });
        }
      }),
  }),
  users: userManagementRouter, // User management CRUD operations
  userImport: userImportRouter, // User import from CSV
  admin: adminRouter,
  permissions: permissionsRouter,
  leadStages: leadStagesRouter,
  leads: leadsRouter,
  customers: customersRouter,
  tasks: tasksRouter,
  meetings: meetingsRouter,
  trainingSessions: trainingSessionsRouter,
  invoices: invoicesRouter,
  payments: paymentsRouter,
  activityLogs: activityLogsRouter,
  notifications: notificationsRouter,
  callLogs: callLogsRouter,
  calendar: calendarRouter,
  dashboard: dashboardRouter,
  leadFields: leadFieldsRouter,
  leadTabs: leadTabsRouter,
  leadNotes: leadNotesRouter,
  leadAttachments: leadAttachmentsRouter,
  leadReminders: leadRemindersRouter,
  leadActivity: leadActivityRouter,
  subscriptions: subscriptionsRouter,
  reports: reportsRouter,
  profileLayout: profileLayoutRouter,
  contracts: contractsRouter,
  contractTemplates: contractTemplatesRouter,
  emailTemplates: emailTemplatesRouter,
  customRoles: customRolesRouter,
  teams: teamsRouter,
  impersonation: impersonationRouter,
  ats: atsRouter,
  analytics: analyticsRouter,
  workflow: workflowRouter,
  pipeline: pipelineRouter,
});
export type AppRouter = typeof appRouter;
