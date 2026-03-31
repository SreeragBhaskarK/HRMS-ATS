import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getDb } from "../db";
import {
  contracts,
  contractAuditLogs,
  users,
  leads,
  type Contract,
  type ContractAuditLog,
} from "../../drizzle/schema";
import { eq, desc, and } from "drizzle-orm";
import {
  adminProcedure,
  protectedProcedure,
  publicProcedure,
  router,
} from "../_core/trpc";
import { randomBytes } from "crypto";
import { notifyOwner } from "../_core/notification";
import { storagePut } from "../storage";

// ─── IP Helpers ───────────────────────────────────────────────────────────────
function extractIp(req: any): string {
  const forwarded = req.headers?.["x-forwarded-for"];
  if (forwarded) {
    const first = (typeof forwarded === "string" ? forwarded : forwarded[0])
      .split(",")[0]
      .trim();
    if (first) return first;
  }
  return req.ip || req.socket?.remoteAddress || "0.0.0.0";
}

async function lookupGeo(
  ip: string
): Promise<{ country: string; city: string; location: string }> {
  try {
    // Skip geo lookup for private/loopback IPs
    if (
      ip === "0.0.0.0" ||
      ip.startsWith("127.") ||
      ip.startsWith("::") ||
      ip.startsWith("10.") ||
      ip.startsWith("192.168.")
    ) {
      return { country: "Local", city: "Local", location: "Local Network" };
    }
    const res = await fetch(
      `http://ip-api.com/json/${ip}?fields=country,city,status`,
      { signal: AbortSignal.timeout(3000) }
    );
    if (!res.ok) throw new Error("geo lookup failed");
    const data = (await res.json()) as any;
    if (data.status === "success") {
      const city = data.city || "";
      const country = data.country || "";
      return {
        country,
        city,
        location: [city, country].filter(Boolean).join(", ") || ip,
      };
    }
  } catch {
    // Fail silently — geo is optional
  }
  return { country: "", city: "", location: ip };
}

// ─── PDF Certificate Generator ────────────────────────────────────────────────
async function generateCertificatePdf(
  contract: Contract,
  leadName: string,
  signerName: string
): Promise<Buffer> {
  const PDFDocument = (await import("pdfkit")).default;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 60 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Header
    doc
      .fontSize(22)
      .font("Helvetica-Bold")
      .text("CONTRACT SIGNING CERTIFICATE", { align: "center" });
    doc.moveDown(0.5);
    doc
      .fontSize(11)
      .font("Helvetica")
      .fillColor("#555")
      .text("Legal proof of electronic signature", { align: "center" });
    doc.fillColor("#000");
    doc.moveDown(1);

    // Divider
    doc
      .moveTo(60, doc.y)
      .lineTo(535, doc.y)
      .strokeColor("#333")
      .lineWidth(1)
      .stroke();
    doc.moveDown(1);

    // Contract info
    doc.fontSize(13).font("Helvetica-Bold").text("Contract Details");
    doc.moveDown(0.4);
    doc.fontSize(11).font("Helvetica");
    doc.text(`Title:         ${contract.title}`);
    doc.text(`Contract ID:   #${contract.id}`);
    doc.text(`Lead / Client: ${leadName}`);
    doc.moveDown(1);

    // Event table
    doc.fontSize(13).font("Helvetica-Bold").text("Audit Trail");
    doc.moveDown(0.4);

    const events = [
      {
        label: "Sent",
        ts: contract.sentAt ? new Date(contract.sentAt).toUTCString() : "—",
        ip: contract.sentIp || "—",
        location: "—",
      },
      {
        label: "Viewed",
        ts: contract.viewedAt ? new Date(contract.viewedAt).toUTCString() : "—",
        ip: contract.viewedIp || "—",
        location: contract.viewedLocation || "—",
      },
      {
        label: "Signed",
        ts: contract.signedAt ? new Date(contract.signedAt).toUTCString() : "—",
        ip: contract.signedIp || "—",
        location: contract.signedLocation || "—",
      },
    ];

    const colX = [60, 160, 290, 410];
    const headers = ["Event", "Timestamp (UTC)", "IP Address", "Location"];
    doc.fontSize(10).font("Helvetica-Bold");
    headers.forEach((h, i) =>
      doc.text(h, colX[i], doc.y, { width: 120, continued: i < 3 })
    );
    doc.moveDown(0.3);
    doc
      .moveTo(60, doc.y)
      .lineTo(535, doc.y)
      .strokeColor("#aaa")
      .lineWidth(0.5)
      .stroke();
    doc.moveDown(0.3);

    doc.font("Helvetica").fontSize(9);
    for (const ev of events) {
      const y = doc.y;
      doc.text(ev.label, colX[0], y, { width: 90 });
      doc.text(ev.ts, colX[1], y, { width: 120 });
      doc.text(ev.ip, colX[2], y, { width: 110 });
      doc.text(ev.location, colX[3], y, { width: 120 });
      doc.moveDown(0.8);
    }

    doc.moveDown(1);
    doc
      .moveTo(60, doc.y)
      .lineTo(535, doc.y)
      .strokeColor("#333")
      .lineWidth(1)
      .stroke();
    doc.moveDown(1);

    // Signature
    doc.fontSize(13).font("Helvetica-Bold").text("Electronic Signature");
    doc.moveDown(0.4);
    doc.fontSize(11).font("Helvetica");
    doc.text(`Signed by:     ${signerName}`);
    doc.text(
      `Signed at:     ${contract.signedAt ? new Date(contract.signedAt).toUTCString() : "—"}`
    );
    doc.text(`IP Address:    ${contract.signedIp || "—"}`);
    doc.text(`Location:      ${contract.signedLocation || "—"}`);

    if (
      contract.signatureData &&
      contract.signatureData.startsWith("data:image")
    ) {
      doc.moveDown(0.5);
      doc.text("Signature Image:");
      doc.moveDown(0.3);
      const imgData = Buffer.from(
        contract.signatureData.split(",")[1],
        "base64"
      );
      try {
        doc.image(imgData, { width: 200, height: 80 });
      } catch {
        doc.text("[Signature image could not be rendered]");
      }
    }

    doc.moveDown(2);
    doc
      .fontSize(9)
      .fillColor("#888")
      .text(
        "This certificate was automatically generated by the CRM system and serves as legal proof of electronic contract signing.",
        { align: "center" }
      );

    doc.end();
  });
}

// ─── Router ───────────────────────────────────────────────────────────────────
export const contractsRouter = router({
  // List contracts for a lead
  list: protectedProcedure
    .input(z.object({ leadId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const rows = await db
        .select()
        .from(contracts)
        .where(eq(contracts.leadId, input.leadId))
        .orderBy(desc(contracts.createdAt));
      return rows;
    }),

  // Get single contract with audit logs
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [contract] = await db
        .select()
        .from(contracts)
        .where(eq(contracts.id, input.id));
      if (!contract) throw new TRPCError({ code: "NOT_FOUND" });
      const auditLogs = await db
        .select()
        .from(contractAuditLogs)
        .where(eq(contractAuditLogs.contractId, input.id))
        .orderBy(desc(contractAuditLogs.timestamp));
      return { contract, auditLogs };
    }),

  // Create draft contract
  create: protectedProcedure
    .input(
      z.object({
        leadId: z.number(),
        title: z.string().min(1),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const ip = extractIp(ctx.req);
      const [result] = await db.insert(contracts).values({
        leadId: input.leadId,
        title: input.title,
        content: input.content,
        status: "draft",
      });
      const contractId = result.insertId;
      // Audit log
      await db.insert(contractAuditLogs).values({
        contractId,
        event: "created",
        userId: ctx.user.id,
        ipAddress: ip,
        userAgent: ctx.req.headers?.["user-agent"] || "",
        location: "Internal",
      });
      return { id: contractId };
    }),

  // Update draft contract
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        content: z.string().min(1).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [existing] = await db
        .select()
        .from(contracts)
        .where(eq(contracts.id, input.id));
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      if (existing.status !== "draft")
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Only draft contracts can be edited",
        });
      await db
        .update(contracts)
        .set({
          ...(input.title ? { title: input.title } : {}),
          ...(input.content ? { content: input.content } : {}),
        })
        .where(eq(contracts.id, input.id));
      return { success: true };
    }),

  // Send contract (generate signing token, record sent event)
  send: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [contract] = await db
        .select()
        .from(contracts)
        .where(eq(contracts.id, input.id));
      if (!contract) throw new TRPCError({ code: "NOT_FOUND" });
      if (contract.status === "signed")
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Contract already signed",
        });

      const ip = extractIp(ctx.req);
      const token = randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

      await db
        .update(contracts)
        .set({
          status: "sent",
          signingToken: token,
          tokenExpiresAt: expiresAt,
          sentAt: new Date(),
          sentBy: ctx.user.id,
          sentIp: ip,
        })
        .where(eq(contracts.id, input.id));

      // Audit log
      await db.insert(contractAuditLogs).values({
        contractId: input.id,
        event: "sent",
        userId: ctx.user.id,
        ipAddress: ip,
        userAgent: ctx.req.headers?.["user-agent"] || "",
        location: "Internal",
      });

      // Notify owner
      await notifyOwner({
        title: "Contract Sent",
        content: `Contract "${contract.title}" was sent by ${ctx.user.name} from IP ${ip}`,
      }).catch(() => {});

      return { token, signingUrl: `/sign/${token}` };
    }),

  // Get contract by signing token (public — no auth required)
  getByToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [contract] = await db
        .select()
        .from(contracts)
        .where(eq(contracts.signingToken, input.token));
      if (!contract)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Contract not found or link expired",
        });
      if (
        contract.tokenExpiresAt &&
        new Date(contract.tokenExpiresAt) < new Date()
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Signing link has expired",
        });
      }
      if (contract.status === "signed") {
        return { contract, alreadySigned: true };
      }
      return { contract, alreadySigned: false };
    }),

  // Record view event (called when customer opens the signing page)
  recordView: publicProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [contract] = await db
        .select()
        .from(contracts)
        .where(eq(contracts.signingToken, input.token));
      if (!contract) throw new TRPCError({ code: "NOT_FOUND" });
      if (contract.status === "signed") return { success: true }; // already signed, no-op

      const ip = extractIp(ctx.req);
      const geo = await lookupGeo(ip);
      const ua = ctx.req.headers?.["user-agent"] || "";

      // Only record first view
      if (!contract.viewedAt) {
        await db
          .update(contracts)
          .set({
            status: "viewed",
            viewedAt: new Date(),
            viewedIp: ip,
            viewedUserAgent: ua,
            viewedLocation: geo.location,
          })
          .where(eq(contracts.id, contract.id));
      }

      // Always log
      await db.insert(contractAuditLogs).values({
        contractId: contract.id,
        event: "viewed",
        userId: null,
        ipAddress: ip,
        userAgent: ua,
        country: geo.country,
        city: geo.city,
        location: geo.location,
      });

      // Notify owner
      await notifyOwner({
        title: "Contract Viewed",
        content: `Contract "${contract.title}" was opened from IP ${ip} (${geo.location})`,
      }).catch(() => {});

      return { success: true };
    }),

  // Sign contract
  sign: publicProcedure
    .input(
      z.object({
        token: z.string(),
        signatureData: z.string().min(1), // base64 image
        signerName: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [contract] = await db
        .select()
        .from(contracts)
        .where(eq(contracts.signingToken, input.token));
      if (!contract) throw new TRPCError({ code: "NOT_FOUND" });
      if (contract.status === "signed")
        throw new TRPCError({ code: "BAD_REQUEST", message: "Already signed" });
      if (
        contract.tokenExpiresAt &&
        new Date(contract.tokenExpiresAt) < new Date()
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Signing link has expired",
        });
      }

      const ip = extractIp(ctx.req);
      if (!ip || ip === "0.0.0.0") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "IP address could not be captured. Signing blocked for compliance.",
        });
      }

      const geo = await lookupGeo(ip);
      const ua = ctx.req.headers?.["user-agent"] || "";

      // Get lead name for certificate
      const [lead] = await db
        .select({ name: leads.name })
        .from(leads)
        .where(eq(leads.id, contract.leadId));
      const leadName = lead?.name || "Unknown";

      // Update contract
      await db
        .update(contracts)
        .set({
          status: "signed",
          signedAt: new Date(),
          signedIp: ip,
          signedUserAgent: ua,
          signedLocation: geo.location,
          signatureData: input.signatureData,
        })
        .where(eq(contracts.id, contract.id));

      // Audit log
      await db.insert(contractAuditLogs).values({
        contractId: contract.id,
        event: "signed",
        userId: null,
        ipAddress: ip,
        userAgent: ua,
        country: geo.country,
        city: geo.city,
        location: geo.location,
      });

      // Generate PDF certificate
      try {
        // Fetch updated contract with all fields
        const [signedContract] = await db
          .select()
          .from(contracts)
          .where(eq(contracts.id, contract.id));
        const pdfBuffer = await generateCertificatePdf(
          signedContract,
          leadName,
          input.signerName
        );
        const fileKey = `contracts/certificate-${contract.id}-${Date.now()}.pdf`;
        const { url } = await storagePut(fileKey, pdfBuffer, "application/pdf");
        await db
          .update(contracts)
          .set({ certificateUrl: url })
          .where(eq(contracts.id, contract.id));
      } catch (err) {
        console.error("[Contract] PDF generation failed:", err);
        // Don't block signing if PDF fails
      }

      // Notify owner
      await notifyOwner({
        title: "Contract Signed",
        content: `Contract "${contract.title}" was signed by ${input.signerName} from IP ${ip} (${geo.location})`,
      }).catch(() => {});

      return { success: true, location: geo.location };
    }),

  // Get full audit log for a contract
  getAuditLog: protectedProcedure
    .input(z.object({ contractId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const logs = await db
        .select()
        .from(contractAuditLogs)
        .where(eq(contractAuditLogs.contractId, input.contractId))
        .orderBy(desc(contractAuditLogs.timestamp));
      return logs;
    }),

  // Delete draft contract
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [contract] = await db
        .select()
        .from(contracts)
        .where(eq(contracts.id, input.id));
      if (!contract) throw new TRPCError({ code: "NOT_FOUND" });
      if (contract.status === "signed")
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Signed contracts cannot be deleted",
        });
      await db.delete(contracts).where(eq(contracts.id, input.id));
      return { success: true };
    }),
});

// ─── Contract Templates Router ────────────────────────────────────────────────
import { contractTemplates } from "../../drizzle/schema";

export const contractTemplatesRouter = router({
  // List all templates (without content for performance)
  list: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db)
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database unavailable",
      });
    return db
      .select({
        id: contractTemplates.id,
        title: contractTemplates.title,
        description: contractTemplates.description,
        usageCount: contractTemplates.usageCount,
        createdBy: contractTemplates.createdBy,
        createdAt: contractTemplates.createdAt,
        updatedAt: contractTemplates.updatedAt,
      })
      .from(contractTemplates)
      .orderBy(desc(contractTemplates.updatedAt));
  }),

  // Get single template with full content
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [tpl] = await db
        .select()
        .from(contractTemplates)
        .where(eq(contractTemplates.id, input.id));
      if (!tpl) throw new TRPCError({ code: "NOT_FOUND" });
      return tpl;
    }),

  // Create template (admin only)
  create: adminProcedure
    .input(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const [result] = await db.insert(contractTemplates).values({
        title: input.title,
        description: input.description ?? null,
        content: input.content,
        createdBy: ctx.user.id,
      });
      return { id: (result as any).insertId };
    }),

  // Update template (admin only)
  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        description: z.string().optional(),
        content: z.string().min(1).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      const updates: Record<string, unknown> = {};
      if (input.title !== undefined) updates.title = input.title;
      if (input.description !== undefined)
        updates.description = input.description;
      if (input.content !== undefined) updates.content = input.content;
      await db
        .update(contractTemplates)
        .set(updates)
        .where(eq(contractTemplates.id, input.id));
      return { success: true };
    }),

  // Delete template (admin only)
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      await db
        .delete(contractTemplates)
        .where(eq(contractTemplates.id, input.id));
      return { success: true };
    }),

  // Increment usage count (called when a contract is created from this template)
  incrementUsage: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      // Use raw SQL increment to avoid race conditions
      await db.execute(
        `UPDATE contract_templates SET usageCount = usageCount + 1 WHERE id = ${input.id}`
      );
      return { success: true };
    }),
});
