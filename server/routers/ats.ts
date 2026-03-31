import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import {
  getCandidates,
  getCandidateById,
  createCandidate,
  updateCandidate,
  deleteCandidate,
  getCandidateStats,
  convertCandidateToLead,
  createLead,
  createActivityLog,
} from "../db";
import { TRPCError } from "@trpc/server";

export const atsRouter = router({
  // List all candidates with filters and pagination
  listCandidates: protectedProcedure
    .input(
      z.object({
        status: z
          .enum([
            "screening",
            "interview",
            "offer",
            "onboarding",
            "converted",
            "rejected",
          ])
          .optional(),
        search: z.string().optional(),
        skip: z.number().default(0),
        take: z.number().default(50),
      })
    )
    .query(async ({ input }) => {
      const results = await getCandidates({
        status: input.status,
        search: input.search,
        skip: input.skip,
        take: input.take,
      });
      return results || [];
    }),

  // Get candidate stats
  getStats: protectedProcedure.query(async () => {
    return await getCandidateStats();
  }),

  // Get single candidate with full details
  getCandidate: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const result = await getCandidateById(input.id);
      if (!result)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Candidate not found",
        });
      return result;
    }),

  // Create candidate from resume parsing
  createCandidate: protectedProcedure
    .input(
      z.object({
        fullName: z.string().min(1).max(256),
        email: z.string().email(),
        phone: z.string().optional(),
        location: z.string().optional(),
        currentTitle: z.string().optional(),
        currentCompany: z.string().optional(),
        yearsExperience: z.number().optional(),
        skills: z.array(z.string()).optional(),
        expectedSalary: z.number().optional(),
        availability: z.string().optional(),
        degree: z.string().optional(),
        university: z.string().optional(),
        graduationYear: z.number().optional(),
        resumeUrl: z.string().optional(),
        resumeKey: z.string().optional(),
        source: z.string().default("resume_upload"),
        screeningNotes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const result = await createCandidate({
          fullName: input.fullName,
          email: input.email,
          phone: input.phone,
          location: input.location,
          currentTitle: input.currentTitle,
          currentCompany: input.currentCompany,
          yearsExperience: input.yearsExperience,
          skills: input.skills,
          expectedSalary: input.expectedSalary
            ? input.expectedSalary.toString()
            : undefined,
          availability: input.availability,
          degree: input.degree,
          university: input.university,
          graduationYear: input.graduationYear,
          resumeUrl: input.resumeUrl,
          resumeKey: input.resumeKey,
          source: input.source,
          screeningNotes: input.screeningNotes,
          status: "screening",
        });

        await createActivityLog({
          userId: ctx.user.id,
          action: "created_candidate",
          entityType: "candidate",
          entityId: 0,
          description: `Created candidate: ${input.fullName} from ${input.source}`,
        });

        return { success: true };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `Failed to create candidate: ${error instanceof Error ? error.message : "Unknown error"}`,
        });
      }
    }),

  // Update candidate profile
  updateCandidate: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        fullName: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        location: z.string().optional(),
        currentTitle: z.string().optional(),
        currentCompany: z.string().optional(),
        yearsExperience: z.number().optional(),
        skills: z.array(z.string()).optional(),
        expectedSalary: z.number().optional(),
        availability: z.string().optional(),
        degree: z.string().optional(),
        university: z.string().optional(),
        graduationYear: z.number().optional(),
        status: z
          .enum([
            "screening",
            "interview",
            "offer",
            "onboarding",
            "converted",
            "rejected",
          ])
          .optional(),
        screeningNotes: z.string().optional(),
        internalNotes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      const updateData: any = {};
      if (data.fullName !== undefined) updateData.fullName = data.fullName;
      if (data.email !== undefined) updateData.email = data.email;
      if (data.phone !== undefined) updateData.phone = data.phone;
      if (data.location !== undefined) updateData.location = data.location;
      if (data.currentTitle !== undefined)
        updateData.currentTitle = data.currentTitle;
      if (data.currentCompany !== undefined)
        updateData.currentCompany = data.currentCompany;
      if (data.yearsExperience !== undefined)
        updateData.yearsExperience = data.yearsExperience;
      if (data.skills !== undefined) updateData.skills = data.skills;
      if (data.expectedSalary !== undefined)
        updateData.expectedSalary = data.expectedSalary.toString();
      if (data.availability !== undefined)
        updateData.availability = data.availability;
      if (data.degree !== undefined) updateData.degree = data.degree;
      if (data.university !== undefined)
        updateData.university = data.university;
      if (data.graduationYear !== undefined)
        updateData.graduationYear = data.graduationYear;
      if (data.status !== undefined) updateData.status = data.status;
      if (data.screeningNotes !== undefined)
        updateData.screeningNotes = data.screeningNotes;
      if (data.internalNotes !== undefined)
        updateData.internalNotes = data.internalNotes;

      await updateCandidate(id, updateData);

      await createActivityLog({
        userId: ctx.user.id,
        action: "updated_candidate",
        entityType: "candidate",
        entityId: id,
        description: `Updated candidate #${id}`,
      });

      return { success: true };
    }),

  // Delete candidate
  deleteCandidate: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await deleteCandidate(input.id);

      await createActivityLog({
        userId: ctx.user.id,
        action: "deleted_candidate",
        entityType: "candidate",
        entityId: input.id,
        description: `Deleted candidate #${input.id}`,
      });

      return { success: true };
    }),

  // Convert candidate to lead with field mapping
  convertToLead: protectedProcedure
    .input(
      z.object({
        candidateId: z.number(),
        stageId: z.number().optional(),
        assignedToId: z.number().optional(),
        priority: z.enum(["low", "medium", "high"]).default("medium"),
        sendWelcomeEmail: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Get candidate
        const candidate = await getCandidateById(input.candidateId);
        if (!candidate)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Candidate not found",
          });
        if (candidate.candidate.convertedToLeadId) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Candidate already converted to lead",
          });
        }

        // Create lead from candidate with field mapping
        const leadData = {
          name: candidate.candidate.fullName,
          email: candidate.candidate.email,
          phone: candidate.candidate.phone,
          company: candidate.candidate.currentCompany,
          source: `Resume Upload (Converted from ATS)`,
          stageId: input.stageId,
          assignedToId: input.assignedToId,
          priority: input.priority as any,
          status: "open" as const,
          notes: candidate.candidate.screeningNotes
            ? `${candidate.candidate.screeningNotes}\n\nCandidate Profile:\nTitle: ${candidate.candidate.currentTitle}\nExperience: ${candidate.candidate.yearsExperience} years\nSkills: ${candidate.candidate.skills?.join(", ") || "N/A"}\nEducation: ${candidate.candidate.degree} from ${candidate.candidate.university}`
            : undefined,
        };

        const leadResult = await createLead(leadData);
        // Extract the lead ID from the insert result - Drizzle returns insertId
        const leadId =
          (leadResult as any)?.insertId ||
          (leadResult as any)?.[0]?.insertId ||
          0;

        if (!leadId) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to create lead: no ID returned",
          });
        }

        // Mark candidate as converted
        await convertCandidateToLead(input.candidateId, leadId, ctx.user.id);

        // Log activity
        await createActivityLog({
          userId: ctx.user.id,
          action: "converted_candidate_to_lead",
          entityType: "candidate",
          entityId: input.candidateId,
          description: `Converted candidate #${input.candidateId} (${candidate.candidate.fullName}) to lead #${leadId}`,
        });

        return { success: true, leadId };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `Failed to convert candidate to lead: ${error instanceof Error ? error.message : "Unknown error"}`,
        });
      }
    }),

  // Get field mapping preview
  getFieldMapping: protectedProcedure
    .input(z.object({ candidateId: z.number() }))
    .query(async ({ input }) => {
      const candidate = await getCandidateById(input.candidateId);
      if (!candidate)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Candidate not found",
        });

      return {
        mapping: [
          {
            atsField: "Full Name",
            leadField: "Name",
            value: candidate.candidate.fullName,
          },
          {
            atsField: "Email",
            leadField: "Email",
            value: candidate.candidate.email,
          },
          {
            atsField: "Phone",
            leadField: "Phone",
            value: candidate.candidate.phone,
          },
          {
            atsField: "Current Company",
            leadField: "Company",
            value: candidate.candidate.currentCompany,
          },
          {
            atsField: "Current Title",
            leadField: "Custom: Title",
            value: candidate.candidate.currentTitle,
          },
          {
            atsField: "Skills",
            leadField: "Custom: Skills",
            value: candidate.candidate.skills?.join(", "),
          },
          {
            atsField: "Years Experience",
            leadField: "Custom: Experience",
            value: candidate.candidate.yearsExperience,
          },
          {
            atsField: "Expected Salary",
            leadField: "Value",
            value: candidate.candidate.expectedSalary,
          },
          {
            atsField: "Education",
            leadField: "Custom: Education",
            value: `${candidate.candidate.degree} from ${candidate.candidate.university}`,
          },
          {
            atsField: "Screening Notes",
            leadField: "Notes",
            value: candidate.candidate.screeningNotes,
          },
        ],
      };
    }),
});
