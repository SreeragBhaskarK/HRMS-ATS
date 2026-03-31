import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getDb } from "../db";
import {
  profileSections,
  profileSectionFields,
  leadFieldDefinitions,
  type ProfileSection,
  type ProfileSectionField,
  type LeadFieldDefinition,
} from "../../drizzle/schema";
import { eq, asc } from "drizzle-orm";
import { adminProcedure, protectedProcedure, router } from "../_core/trpc";

// ─── Helpers ──────────────────────────────────────────────────────────────────
async function getSectionsWithFields() {
  const database = await getDb();
  if (!database)
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  const sections = await database
    .select()
    .from(profileSections)
    .where(eq(profileSections.isActive, true))
    .orderBy(asc(profileSections.sortOrder));

  const fields = await database
    .select()
    .from(profileSectionFields)
    .orderBy(asc(profileSectionFields.sortOrder));

  const customDefs = await database.select().from(leadFieldDefinitions);

  return sections.map((s: ProfileSection) => ({
    ...s,
    fields: fields
      .filter((f: ProfileSectionField) => f.sectionId === s.id)
      .map((f: ProfileSectionField) => ({
        ...f,
        customFieldDef: f.customFieldId
          ? (customDefs.find(
              (d: LeadFieldDefinition) => d.id === f.customFieldId
            ) ?? null)
          : null,
      })),
  }));
}

// ─── Router ───────────────────────────────────────────────────────────────────
export const profileLayoutRouter = router({
  // Get all sections with their fields (any authenticated user)
  getSections: protectedProcedure.query(async () => {
    return getSectionsWithFields();
  }),

  // Create a new section (admin only)
  createSection: adminProcedure
    .input(
      z.object({
        name: z.string().min(1).max(64),
        visibleToRoles: z
          .array(z.string())
          .default(["admin", "staff", "trainer", "customer"]),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const existing = await database
        .select()
        .from(profileSections)
        .orderBy(asc(profileSections.sortOrder));
      const maxOrder =
        existing.length > 0
          ? Math.max(...existing.map((s: { sortOrder: number }) => s.sortOrder))
          : 0;
      const [result] = await database.insert(profileSections).values({
        name: input.name,
        sortOrder: maxOrder + 1,
        isSystem: false,
        isActive: true,
        visibleToRoles: input.visibleToRoles,
      });
      return { id: result.insertId };
    }),

  // Update section name / visibility (admin only)
  updateSection: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).max(64).optional(),
        isActive: z.boolean().optional(),
        visibleToRoles: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const { id, ...data } = input;
      const updates: Record<string, unknown> = {};
      if (data.name !== undefined) updates.name = data.name;
      if (data.isActive !== undefined) updates.isActive = data.isActive;
      if (data.visibleToRoles !== undefined)
        updates.visibleToRoles = data.visibleToRoles;
      if (Object.keys(updates).length === 0) return { ok: true };
      await database
        .update(profileSections)
        .set(updates)
        .where(eq(profileSections.id, id));
      return { ok: true };
    }),

  // Delete a section (admin only, non-system only)
  deleteSection: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [section] = await database
        .select()
        .from(profileSections)
        .where(eq(profileSections.id, input.id));
      if (!section) throw new TRPCError({ code: "NOT_FOUND" });
      if (section.isSystem)
        throw new TRPCError({
          code: "FORBIDDEN",
          message:
            "Cannot delete system sections. You can rename or hide them instead.",
        });
      await database
        .delete(profileSections)
        .where(eq(profileSections.id, input.id));
      return { ok: true };
    }),

  // Reorder sections (admin only) — pass array of { id, sortOrder }
  reorderSections: adminProcedure
    .input(z.array(z.object({ id: z.number(), sortOrder: z.number() })))
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      await Promise.all(
        input.map(s =>
          database
            .update(profileSections)
            .set({ sortOrder: s.sortOrder })
            .where(eq(profileSections.id, s.id))
        )
      );
      return { ok: true };
    }),

  // Add a field to a section (admin only)
  addField: adminProcedure
    .input(
      z.object({
        sectionId: z.number(),
        fieldKey: z.string().max(64).nullable().optional(),
        customFieldId: z.number().nullable().optional(),
        label: z.string().min(1).max(128),
        isRequired: z.boolean().default(false),
        isLocked: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const existing = await database
        .select()
        .from(profileSectionFields)
        .where(eq(profileSectionFields.sectionId, input.sectionId));
      const maxOrder =
        existing.length > 0
          ? Math.max(...existing.map((f: { sortOrder: number }) => f.sortOrder))
          : 0;
      const [result] = await database.insert(profileSectionFields).values({
        sectionId: input.sectionId,
        fieldKey: input.fieldKey ?? null,
        customFieldId: input.customFieldId ?? null,
        label: input.label,
        sortOrder: maxOrder + 1,
        isRequired: input.isRequired,
        isVisible: true,
        isLocked: input.isLocked,
      });
      return { id: result.insertId };
    }),

  // Update a field (label, visibility, required) (admin only)
  updateField: adminProcedure
    .input(
      z.object({
        id: z.number(),
        label: z.string().min(1).max(128).optional(),
        isRequired: z.boolean().optional(),
        isVisible: z.boolean().optional(),
        sectionId: z.number().optional(), // move to different section
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const { id, ...data } = input;
      const updates: Record<string, unknown> = {};
      if (data.label !== undefined) updates.label = data.label;
      if (data.isRequired !== undefined) updates.isRequired = data.isRequired;
      if (data.isVisible !== undefined) updates.isVisible = data.isVisible;
      if (data.sectionId !== undefined) updates.sectionId = data.sectionId;
      if (Object.keys(updates).length === 0) return { ok: true };
      await database
        .update(profileSectionFields)
        .set(updates)
        .where(eq(profileSectionFields.id, id));
      return { ok: true };
    }),

  // Delete a field (admin only, non-locked only)
  deleteField: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [field] = await database
        .select()
        .from(profileSectionFields)
        .where(eq(profileSectionFields.id, input.id));
      if (!field) throw new TRPCError({ code: "NOT_FOUND" });
      if (field.isLocked)
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "This field is locked and cannot be removed.",
        });
      await database
        .delete(profileSectionFields)
        .where(eq(profileSectionFields.id, input.id));
      return { ok: true };
    }),

  // Reorder fields within a section (admin only)
  reorderFields: adminProcedure
    .input(
      z.array(
        z.object({
          id: z.number(),
          sortOrder: z.number(),
          sectionId: z.number(),
        })
      )
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      await Promise.all(
        input.map(f =>
          database
            .update(profileSectionFields)
            .set({ sortOrder: f.sortOrder, sectionId: f.sectionId })
            .where(eq(profileSectionFields.id, f.id))
        )
      );
      return { ok: true };
    }),

  // Save entire layout in one shot (sections + fields order) (admin only)
  saveLayout: adminProcedure
    .input(
      z.object({
        sections: z.array(
          z.object({
            id: z.number(),
            name: z.string(),
            sortOrder: z.number(),
            isActive: z.boolean(),
            visibleToRoles: z.array(z.string()),
            fields: z.array(
              z.object({
                id: z.number(),
                sortOrder: z.number(),
                sectionId: z.number(),
                label: z.string(),
                isRequired: z.boolean(),
                isVisible: z.boolean(),
              })
            ),
          })
        ),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      await Promise.all(
        input.sections.map(s =>
          database
            .update(profileSections)
            .set({
              name: s.name,
              sortOrder: s.sortOrder,
              isActive: s.isActive,
              visibleToRoles: s.visibleToRoles,
            })
            .where(eq(profileSections.id, s.id))
        )
      );
      const allFields = input.sections.flatMap(s => s.fields);
      await Promise.all(
        allFields.map(f =>
          database
            .update(profileSectionFields)
            .set({
              sortOrder: f.sortOrder,
              sectionId: f.sectionId,
              label: f.label,
              isRequired: f.isRequired,
              isVisible: f.isVisible,
            })
            .where(eq(profileSectionFields.id, f.id))
        )
      );
      return { ok: true };
    }),
});
