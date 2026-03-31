/**
 * Bulk Lead Import Handler
 * POST /api/import/leads
 * Accepts: multipart/form-data
 *   - file: CSV or XLSX file
 *   - zipFile: (optional) ZIP containing resume files
 *   - mapping: JSON string of column → field mappings
 *   - duplicateAction: "skip" | "update" | "create"
 */
import type { Express } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import JSZip from "jszip";
import { nanoid } from "nanoid";
import { getDb } from "./db";
import {
  leads,
  leadAssignments,
  leadNotes,
  leadAttachments,
  users,
  leadStages,
} from "../drizzle/schema";
import { eq, or } from "drizzle-orm";
import { storagePut } from "./storage";
import { notifyOwner } from "./_core/notification";
import { sdk } from "./_core/sdk";

const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB for ZIP files
});

interface ColumnMapping {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  source?: string;
  stage?: string;
  status?: string;
  priority?: string;
  value?: string;
  notes?: string;
  assignedUsers?: string;
  resumeUrl?: string;
  resumeFileName?: string;
}

interface ImportRow {
  rowIndex: number;
  rawData: Record<string, string>;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  source?: string;
  stage?: string;
  status?: string;
  priority?: string;
  value?: string;
  notes?: string;
  assignedUsers?: string;
  resumeUrl?: string;
  resumeFileName?: string;
}

interface ImportResult {
  rowIndex: number;
  status: "success" | "failed" | "skipped";
  leadId?: number;
  name: string;
  email?: string;
  error?: string;
}

function parseFileToRows(
  buffer: Buffer,
  mimetype: string
): Record<string, string>[] {
  let workbook: XLSX.WorkBook;
  if (mimetype === "text/csv" || mimetype === "application/csv") {
    workbook = XLSX.read(buffer, { type: "buffer", raw: false });
  } else {
    workbook = XLSX.read(buffer, { type: "buffer" });
  }
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, {
    defval: "",
    raw: false,
  });
  return rows;
}

function mapRow(
  raw: Record<string, string>,
  mapping: ColumnMapping
): ImportRow & { rawData: Record<string, string> } {
  const get = (col?: string) =>
    col && raw[col] !== undefined ? String(raw[col]).trim() : undefined;
  return {
    rowIndex: 0,
    rawData: raw,
    name: get(mapping.name) ?? "",
    email: get(mapping.email) || undefined,
    phone: get(mapping.phone) || undefined,
    company: get(mapping.company) || undefined,
    source: get(mapping.source) || undefined,
    stage: get(mapping.stage) || undefined,
    status: get(mapping.status) || undefined,
    priority: get(mapping.priority) || undefined,
    value: get(mapping.value) || undefined,
    notes: get(mapping.notes) || undefined,
    assignedUsers: get(mapping.assignedUsers) || undefined,
    resumeUrl: get(mapping.resumeUrl) || undefined,
    resumeFileName: get(mapping.resumeFileName) || undefined,
  };
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function registerLeadImportRoute(app: Express) {
  app.post(
    "/api/import/leads",
    (req: any, res: any, next: any) => {
      importUpload.fields([
        { name: "file", maxCount: 1 },
        { name: "zipFile", maxCount: 1 },
      ])(req, res, (err: any) => {
        if (err) {
          return res.status(400).json({ error: err.message ?? "Upload error" });
        }
        next();
      });
    },
    async (req: any, res: any) => {
      try {
        // ── Auth ──────────────────────────────────────────────────────────────
        let currentUser: any = null;
        try {
          currentUser = await sdk.authenticateRequest(req);
        } catch {
          return res.status(401).json({ error: "Unauthorized" });
        }
        if (!currentUser || !["admin", "staff"].includes(currentUser.role)) {
          return res
            .status(403)
            .json({ error: "Forbidden: admin or staff only" });
        }

        const files = req.files as Record<string, Express.Multer.File[]>;
        const csvFile = files?.file?.[0];
        const zipFile = files?.zipFile?.[0];

        if (!csvFile) {
          return res.status(400).json({ error: "No CSV/XLSX file provided" });
        }

        // ── Parse mapping ─────────────────────────────────────────────────────
        let mapping: ColumnMapping = {};
        try {
          mapping = JSON.parse(req.body?.mapping ?? "{}");
        } catch {
          return res.status(400).json({ error: "Invalid column mapping JSON" });
        }

        const duplicateAction: "skip" | "update" | "create" =
          req.body?.duplicateAction ?? "skip";

        // ── Parse CSV/XLSX ────────────────────────────────────────────────────
        let rawRows: Record<string, string>[];
        try {
          rawRows = parseFileToRows(csvFile.buffer, csvFile.mimetype);
        } catch (e: any) {
          return res
            .status(400)
            .json({ error: `Failed to parse file: ${e.message}` });
        }

        if (rawRows.length === 0) {
          return res
            .status(400)
            .json({ error: "File is empty or has no data rows" });
        }

        // ── Parse ZIP ─────────────────────────────────────────────────────────
        let zipContents: Map<string, Buffer> = new Map();
        if (zipFile) {
          try {
            const zip = await JSZip.loadAsync(zipFile.buffer);
            for (const [filename, zipEntry] of Object.entries(zip.files)) {
              if (!zipEntry.dir) {
                const buf = await zipEntry.async("nodebuffer");
                // Store by base filename (lowercase) for matching
                const baseName = filename.split("/").pop() ?? filename;
                zipContents.set(baseName.toLowerCase(), buf);
                zipContents.set(filename.toLowerCase(), buf);
              }
            }
          } catch (e: any) {
            return res
              .status(400)
              .json({ error: `Failed to parse ZIP: ${e.message}` });
          }
        }

        // ── Load reference data ───────────────────────────────────────────────
        const db = await getDb();
        if (!db) {
          return res.status(500).json({ error: "Database unavailable" });
        }

        const allStages = await db
          .select()
          .from(leadStages)
          .orderBy(leadStages.position);
        const stageMap = new Map<string, number>();
        for (const s of allStages) {
          stageMap.set(s.name.toLowerCase(), s.id);
        }

        const allUsers = await db
          .select({ id: users.id, email: users.email, name: users.name })
          .from(users);
        const userByEmail = new Map<string, number>();
        for (const u of allUsers) {
          if (u.email) userByEmail.set(u.email.toLowerCase(), u.id);
        }

        // ── Process rows ──────────────────────────────────────────────────────
        const results: ImportResult[] = [];
        let successCount = 0;
        let failedCount = 0;
        let skippedCount = 0;

        for (let i = 0; i < rawRows.length; i++) {
          const raw = rawRows[i];
          const row = mapRow(raw, mapping);
          row.rowIndex = i + 2; // 1-based + header row

          // Validation
          if (!row.name || row.name.trim() === "") {
            results.push({
              rowIndex: row.rowIndex,
              status: "failed",
              name: row.name || "(empty)",
              error: "Name is required",
            });
            failedCount++;
            continue;
          }
          if (row.email && !validateEmail(row.email)) {
            results.push({
              rowIndex: row.rowIndex,
              status: "failed",
              name: row.name,
              email: row.email,
              error: "Invalid email format",
            });
            failedCount++;
            continue;
          }

          // Duplicate detection
          let existingLeadId: number | undefined;
          if (row.email || row.phone) {
            const conditions = [];
            if (row.email) conditions.push(eq(leads.email, row.email));
            if (row.phone) conditions.push(eq(leads.phone, row.phone));
            const existing = await db
              .select({ id: leads.id })
              .from(leads)
              .where(or(...conditions))
              .limit(1);
            if (existing.length > 0) {
              existingLeadId = existing[0].id;
            }
          }

          if (existingLeadId && duplicateAction === "skip") {
            results.push({
              rowIndex: row.rowIndex,
              status: "skipped",
              name: row.name,
              email: row.email,
              error: "Duplicate (email/phone match)",
            });
            skippedCount++;
            continue;
          }

          // Resolve stage
          const stageId = row.stage
            ? (stageMap.get(row.stage.toLowerCase()) ?? undefined)
            : undefined;

          // Resolve status
          const validStatuses = ["open", "won", "lost"];
          const status =
            row.status && validStatuses.includes(row.status.toLowerCase())
              ? (row.status.toLowerCase() as "open" | "won" | "lost")
              : "open";

          // Resolve priority
          const validPriorities = ["low", "medium", "high"];
          const priority =
            row.priority && validPriorities.includes(row.priority.toLowerCase())
              ? (row.priority.toLowerCase() as "low" | "medium" | "high")
              : "medium";

          // Resolve value
          const value = row.value
            ? parseFloat(row.value.replace(/[^0-9.]/g, "")) || undefined
            : undefined;

          try {
            let leadId: number;

            if (existingLeadId && duplicateAction === "update") {
              // Update existing lead
              await db
                .update(leads)
                .set({
                  name: row.name,
                  email: row.email ?? null,
                  phone: row.phone ?? null,
                  company: row.company ?? null,
                  source: row.source ?? null,
                  stageId: stageId ?? null,
                  status,
                  priority,
                  value: value?.toString() ?? null,
                  notes: row.notes ?? null,
                })
                .where(eq(leads.id, existingLeadId));
              leadId = existingLeadId;
            } else {
              // Create new lead
              const insertResult = await db.insert(leads).values({
                name: row.name,
                email: row.email ?? null,
                phone: row.phone ?? null,
                company: row.company ?? null,
                source: row.source ?? null,
                stageId: stageId ?? null,
                assignedToId: currentUser.id,
                status,
                priority,
                value: value?.toString() ?? null,
                notes: row.notes ?? null,
              });
              leadId =
                (insertResult as any).insertId ??
                (insertResult as any)[0]?.insertId;
            }

            // Multi-assign users from comma-separated emails
            if (row.assignedUsers && leadId) {
              const assignEmails = row.assignedUsers
                .split(",")
                .map(e => e.trim().toLowerCase())
                .filter(Boolean);
              for (const email of assignEmails) {
                const userId = userByEmail.get(email);
                if (userId) {
                  // Avoid duplicate assignments
                  const existing = await db
                    .select({ id: leadAssignments.id })
                    .from(leadAssignments)
                    .where(eq(leadAssignments.leadId, leadId))
                    .limit(100);
                  const alreadyAssigned = existing.some(
                    (a: any) => a.userId === userId
                  );
                  if (!alreadyAssigned) {
                    await db.insert(leadAssignments).values({
                      leadId,
                      userId,
                      assignmentRole: "other",
                    });
                  }
                }
              }
            }

            // Create note from notes column
            if (row.notes && leadId) {
              await db.insert(leadNotes).values({
                leadId,
                authorId: currentUser.id,
                content: row.notes,
              });
            }

            // Handle resume attachment
            if (leadId) {
              let resumeBuffer: Buffer | undefined;
              let resumeFilename: string | undefined;
              let resumeMime = "application/octet-stream";

              // Option 1: match from ZIP by filename or email
              if (zipContents.size > 0) {
                const emailBase = row.email
                  ? row.email.toLowerCase().replace(/[^a-z0-9]/g, "_")
                  : undefined;
                const nameBase = row.name
                  .toLowerCase()
                  .replace(/[^a-z0-9]/g, "_");

                // Try matching by resume_file_name column first
                if (row.resumeFileName) {
                  const buf = zipContents.get(row.resumeFileName.toLowerCase());
                  if (buf) {
                    resumeBuffer = buf;
                    resumeFilename = row.resumeFileName;
                  }
                }

                // Try matching by email prefix
                if (!resumeBuffer && emailBase) {
                  for (const [fname, buf] of Array.from(
                    zipContents.entries()
                  )) {
                    if (fname.includes(emailBase)) {
                      resumeBuffer = buf;
                      resumeFilename = fname.split("/").pop() ?? fname;
                      break;
                    }
                  }
                }

                // Try matching by name
                if (!resumeBuffer && nameBase) {
                  for (const [fname, buf] of Array.from(
                    zipContents.entries()
                  )) {
                    if (fname.includes(nameBase)) {
                      resumeBuffer = buf;
                      resumeFilename = fname.split("/").pop() ?? fname;
                      break;
                    }
                  }
                }

                if (resumeFilename) {
                  const ext = (
                    resumeFilename.split(".").pop() ?? ""
                  ).toLowerCase();
                  if (ext === "pdf") resumeMime = "application/pdf";
                  else if (ext === "docx")
                    resumeMime =
                      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
                  else if (ext === "doc") resumeMime = "application/msword";
                }
              }

              // Option 2: download from URL
              if (!resumeBuffer && row.resumeUrl) {
                try {
                  const { default: fetch } = await import("node-fetch");
                  const resp = await fetch(row.resumeUrl, {
                    timeout: 10000,
                  } as any);
                  if (resp.ok) {
                    const arrayBuf = await resp.arrayBuffer();
                    resumeBuffer = Buffer.from(arrayBuf);
                    resumeFilename =
                      row.resumeUrl.split("/").pop()?.split("?")[0] ??
                      "resume.pdf";
                    resumeMime =
                      resp.headers.get("content-type") ?? "application/pdf";
                  }
                } catch {
                  // silently skip if URL download fails
                }
              }

              if (resumeBuffer && resumeFilename) {
                // Validate size (5MB max for resumes)
                if (resumeBuffer.length <= 5 * 1024 * 1024) {
                  const key = `lead-attachments/${leadId}-resume-${nanoid(8)}-${resumeFilename}`;
                  const { url } = await storagePut(
                    key,
                    resumeBuffer,
                    resumeMime
                  );
                  await db.insert(leadAttachments).values({
                    leadId,
                    uploaderId: currentUser.id,
                    filename: resumeFilename,
                    fileUrl: url,
                    fileKey: key,
                    mimeType: resumeMime,
                    fileSize: resumeBuffer.length,
                  });
                }
              }
            }

            results.push({
              rowIndex: row.rowIndex,
              status: "success",
              leadId,
              name: row.name,
              email: row.email,
            });
            successCount++;
          } catch (err: any) {
            results.push({
              rowIndex: row.rowIndex,
              status: "failed",
              name: row.name,
              email: row.email,
              error: err?.message ?? "Unknown error",
            });
            failedCount++;
          }
        }

        // Notify admin
        try {
          await notifyOwner({
            title: "Bulk Lead Import Completed",
            content: `Import by ${currentUser.name}: ${successCount} created, ${skippedCount} skipped, ${failedCount} failed out of ${rawRows.length} total rows.`,
          });
        } catch {
          // non-critical
        }

        return res.json({
          total: rawRows.length,
          success: successCount,
          failed: failedCount,
          skipped: skippedCount,
          results,
        });
      } catch (err: any) {
        console.error("[ImportLeads] Error:", err);
        return res.status(500).json({ error: err?.message ?? "Import failed" });
      }
    }
  );
}
