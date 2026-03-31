import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { emailTemplates, emailTemplateAttachments } from "../../drizzle/schema";
import { eq, and, or, inArray, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

// Helper: check if a user can see a template
function canUserSeeTemplate(
  template: {
    visibility: string;
    visibleToRoles: string;
    createdBy: number | null;
  },
  userId: number,
  userRole: string
): boolean {
  if (userRole === "admin") return true;
  if (template.createdBy === userId) return true;
  if (template.visibility === "global") return true;
  if (template.visibility === "role") {
    try {
      const roles: string[] = JSON.parse(template.visibleToRoles || "[]");
      return roles.includes(userRole);
    } catch {
      return false;
    }
  }
  return false;
}

export const emailTemplatesRouter = router({
  // List templates visible to the current user
  list: protectedProcedure
    .input(
      z.object({
        filter: z
          .enum(["all", "mine", "global", "role"])
          .optional()
          .default("all"),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      const all = await db
        .select({
          id: emailTemplates.id,
          name: emailTemplates.name,
          subject: emailTemplates.subject,
          visibility: emailTemplates.visibility,
          visibleToRoles: emailTemplates.visibleToRoles,
          isLocked: emailTemplates.isLocked,
          usageCount: emailTemplates.usageCount,
          createdBy: emailTemplates.createdBy,
          createdAt: emailTemplates.createdAt,
          updatedAt: emailTemplates.updatedAt,
        })
        .from(emailTemplates)
        .orderBy(desc(emailTemplates.updatedAt));

      // Filter by visibility
      const filtered = all.filter(t =>
        canUserSeeTemplate(t, ctx.user.id, ctx.user.role)
      );

      if (input.filter === "mine")
        return filtered.filter(t => t.createdBy === ctx.user.id);
      if (input.filter === "global")
        return filtered.filter(t => t.visibility === "global");
      if (input.filter === "role")
        return filtered.filter(t => t.visibility === "role");
      return filtered;
    }),

  // Get single template (with content)
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      const [template] = await db
        .select()
        .from(emailTemplates)
        .where(eq(emailTemplates.id, input.id));

      if (!template) throw new TRPCError({ code: "NOT_FOUND" });

      if (!canUserSeeTemplate(template, ctx.user.id, ctx.user.role)) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // Fetch attachments
      const attachments = await db
        .select()
        .from(emailTemplateAttachments)
        .where(eq(emailTemplateAttachments.templateId, input.id))
        .orderBy(emailTemplateAttachments.createdAt);

      return { ...template, attachments };
    }),

  // Create template
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(255),
        subject: z.string().min(1).max(500),
        content: z.string().min(1),
        visibility: z.enum(["private", "role", "global"]).default("private"),
        visibleToRoles: z.array(z.string()).default([]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      // Only admin can create global templates
      if (input.visibility === "global" && ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can create global templates",
        });
      }

      const [result] = await db.insert(emailTemplates).values({
        name: input.name,
        subject: input.subject,
        content: input.content,
        visibility: input.visibility,
        visibleToRoles: JSON.stringify(input.visibleToRoles),
        isLocked: false,
        usageCount: 0,
        createdBy: ctx.user.id,
      });

      return { id: (result as any).insertId };
    }),

  // Update template
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        subject: z.string().min(1).max(500).optional(),
        content: z.string().min(1).optional(),
        visibility: z.enum(["private", "role", "global"]).optional(),
        visibleToRoles: z.array(z.string()).optional(),
        isLocked: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      const [template] = await db
        .select()
        .from(emailTemplates)
        .where(eq(emailTemplates.id, input.id));

      if (!template) throw new TRPCError({ code: "NOT_FOUND" });

      // Permission check
      if (ctx.user.role !== "admin") {
        if (template.createdBy !== ctx.user.id) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You can only edit your own templates",
          });
        }
        if (template.isLocked) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "This template is locked",
          });
        }
        if (input.visibility === "global") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Only admins can create global templates",
          });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.subject !== undefined) updateData.subject = input.subject;
      if (input.content !== undefined) updateData.content = input.content;
      if (input.visibility !== undefined)
        updateData.visibility = input.visibility;
      if (input.visibleToRoles !== undefined)
        updateData.visibleToRoles = JSON.stringify(input.visibleToRoles);
      if (input.isLocked !== undefined && ctx.user.role === "admin")
        updateData.isLocked = input.isLocked;

      if (Object.keys(updateData).length > 0) {
        await db
          .update(emailTemplates)
          .set(updateData)
          .where(eq(emailTemplates.id, input.id));
      }

      return { success: true };
    }),

  // Delete template
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      const [template] = await db
        .select()
        .from(emailTemplates)
        .where(eq(emailTemplates.id, input.id));

      if (!template) throw new TRPCError({ code: "NOT_FOUND" });

      if (ctx.user.role !== "admin" && template.createdBy !== ctx.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only delete your own templates",
        });
      }

      await db.delete(emailTemplates).where(eq(emailTemplates.id, input.id));
      return { success: true };
    }),

  // Increment usage count when template is used
  incrementUsage: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      const [template] = await db
        .select({ usageCount: emailTemplates.usageCount })
        .from(emailTemplates)
        .where(eq(emailTemplates.id, input.id));

      if (template) {
        await db
          .update(emailTemplates)
          .set({ usageCount: (template.usageCount || 0) + 1 })
          .where(eq(emailTemplates.id, input.id));
      }

      return { success: true };
    }),

  // ─── Attachment Management ─────────────────────────────────────────────────

  // Get attachments for a template
  getAttachments: protectedProcedure
    .input(z.object({ templateId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      // Verify template access
      const [template] = await db
        .select({
          id: emailTemplates.id,
          visibility: emailTemplates.visibility,
          visibleToRoles: emailTemplates.visibleToRoles,
          createdBy: emailTemplates.createdBy,
        })
        .from(emailTemplates)
        .where(eq(emailTemplates.id, input.templateId));

      if (!template) throw new TRPCError({ code: "NOT_FOUND" });
      if (!canUserSeeTemplate(template, ctx.user.id, ctx.user.role)) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      return db
        .select()
        .from(emailTemplateAttachments)
        .where(eq(emailTemplateAttachments.templateId, input.templateId))
        .orderBy(emailTemplateAttachments.createdAt);
    }),

  // Add an attachment to a template (after file is already uploaded to S3)
  addAttachment: protectedProcedure
    .input(
      z.object({
        templateId: z.number(),
        filename: z.string().min(1).max(500),
        fileUrl: z.string().url(),
        fileKey: z.string().min(1).max(500),
        mimeType: z.string().min(1).max(100),
        size: z.number().int().positive(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      // Verify template ownership or admin
      const [template] = await db
        .select({
          createdBy: emailTemplates.createdBy,
          isLocked: emailTemplates.isLocked,
        })
        .from(emailTemplates)
        .where(eq(emailTemplates.id, input.templateId));

      if (!template) throw new TRPCError({ code: "NOT_FOUND" });

      if (ctx.user.role !== "admin") {
        if (template.createdBy !== ctx.user.id) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You can only add attachments to your own templates",
          });
        }
        if (template.isLocked) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "This template is locked",
          });
        }
      }

      const [result] = await db.insert(emailTemplateAttachments).values({
        templateId: input.templateId,
        filename: input.filename,
        fileUrl: input.fileUrl,
        fileKey: input.fileKey,
        mimeType: input.mimeType,
        size: input.size,
        uploadedBy: ctx.user.id,
      });

      return { id: (result as any).insertId, success: true };
    }),

  // Remove an attachment from a template
  removeAttachment: protectedProcedure
    .input(z.object({ attachmentId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "DB unavailable",
        });

      const [attachment] = await db
        .select({
          id: emailTemplateAttachments.id,
          templateId: emailTemplateAttachments.templateId,
          uploadedBy: emailTemplateAttachments.uploadedBy,
        })
        .from(emailTemplateAttachments)
        .where(eq(emailTemplateAttachments.id, input.attachmentId));

      if (!attachment) throw new TRPCError({ code: "NOT_FOUND" });

      // Check permission via template
      const [template] = await db
        .select({ createdBy: emailTemplates.createdBy })
        .from(emailTemplates)
        .where(eq(emailTemplates.id, attachment.templateId));

      if (ctx.user.role !== "admin" && template?.createdBy !== ctx.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only remove attachments from your own templates",
        });
      }

      await db
        .delete(emailTemplateAttachments)
        .where(eq(emailTemplateAttachments.id, input.attachmentId));
      return { success: true };
    }),
});
