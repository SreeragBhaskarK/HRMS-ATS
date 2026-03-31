import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { registerStripeWebhook } from "../stripe-webhook";
import multer from "multer";
import { storagePut } from "../storage";
import { nanoid } from "nanoid";
import { registerLeadImportRoute } from "../lead-import";
import "../jobs/cleanupExpiredLocks"; // Start cleanup job

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

// Allowed MIME types for uploads
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
]);

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Stripe webhook MUST be registered before json middleware (needs raw body)
  registerStripeWebhook(app);

  // Configure body parser with larger size limit
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);

  // ─── File Upload Endpoint ─────────────────────────────────────────────────
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB hard limit
    fileFilter: (_req: any, file: any, cb: any) => {
      if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
        cb(null, true);
      } else {
        cb(
          new Error(
            `File type "${file.mimetype}" is not allowed. Accepted: PDF, JPG, PNG, DOCX, XLSX, TXT, CSV`
          )
        );
      }
    },
  });

  app.post(
    "/api/upload/lead-attachment",
    (req: any, res: any, next: any) => {
      upload.single("file")(req, res, (err: any) => {
        if (err) {
          if (err.code === "LIMIT_FILE_SIZE") {
            return res
              .status(413)
              .json({ error: "File too large. Maximum allowed size is 10MB." });
          }
          return res
            .status(415)
            .json({ error: err.message ?? "File upload rejected." });
        }
        next();
      });
    },
    async (req: any, res: any) => {
      try {
        if (!req.file) {
          return res
            .status(400)
            .json({
              error: "No file received. Please select a file to upload.",
            });
        }

        // leadId can come from query string OR multipart body field
        const leadId = (
          req.query.leadId ??
          req.body?.leadId ??
          "unknown"
        ).toString();

        // Sanitise filename
        const originalName = req.file.originalname ?? "file";
        const ext = (originalName.split(".").pop() ?? "bin").toLowerCase();
        const safeName = originalName
          .replace(/[^a-zA-Z0-9._-]/g, "_")
          .substring(0, 80);
        const key = `lead-attachments/${leadId}-${nanoid(10)}-${safeName}`;

        const { url } = await storagePut(
          key,
          req.file.buffer,
          req.file.mimetype
        );

        console.log(
          `[Upload] ✓ ${originalName} → ${key} (${req.file.size} bytes)`
        );

        return res.json({
          url,
          key,
          filename: originalName,
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
        });
      } catch (err: any) {
        console.error("[Upload] Error:", err);
        return res.status(500).json({
          error: err?.message ?? "Upload failed. Please try again.",
        });
      }
    }
  );
  // ─────────────────────────────────────────────────────────────────────────
  // ─── Email Image Upload ─────────────────────────────────────────────────
  const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (_req: any, file: any, cb: any) => {
      const allowed = new Set([
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
      ]);
      if (allowed.has(file.mimetype)) {
        cb(null, true);
      } else {
        cb(
          new Error(
            `Only image files are allowed (JPG, PNG, GIF, WebP). Got: ${file.mimetype}`
          )
        );
      }
    },
  });

  app.post(
    "/api/upload/email-image",
    (req: any, res: any, next: any) => {
      imageUpload.single("image")(req, res, (err: any) => {
        if (err) {
          if (err.code === "LIMIT_FILE_SIZE") {
            return res
              .status(413)
              .json({ error: "Image too large. Maximum size is 10MB." });
          }
          return res
            .status(415)
            .json({ error: err.message ?? "Image upload rejected." });
        }
        next();
      });
    },
    async (req: any, res: any) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: "No image received." });
        }
        const originalName = req.file.originalname ?? "image";
        const safeName = originalName
          .replace(/[^a-zA-Z0-9._-]/g, "_")
          .substring(0, 80);
        const key = `email-images/${nanoid(12)}-${safeName}`;
        const { url } = await storagePut(
          key,
          req.file.buffer,
          req.file.mimetype
        );
        console.log(
          `[EmailImage] ✓ ${originalName} → ${key} (${req.file.size} bytes)`
        );
        return res.json({
          url,
          key,
          filename: originalName,
          mimeType: req.file.mimetype,
          size: req.file.size,
        });
      } catch (err: any) {
        console.error("[EmailImage] Error:", err);
        return res
          .status(500)
          .json({ error: err?.message ?? "Upload failed." });
      }
    }
  );

  // ─── Email Attachment Upload ──────────────────────────────────────────────
  const attachmentUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (_req: any, file: any, cb: any) => {
      const allowed = new Set([
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
      ]);
      if (allowed.has(file.mimetype)) {
        cb(null, true);
      } else {
        cb(
          new Error(
            `File type not allowed. Accepted: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG.`
          )
        );
      }
    },
  });

  app.post(
    "/api/upload/email-attachment",
    (req: any, res: any, next: any) => {
      attachmentUpload.single("file")(req, res, (err: any) => {
        if (err) {
          if (err.code === "LIMIT_FILE_SIZE") {
            return res
              .status(413)
              .json({ error: "File too large. Maximum size is 10MB." });
          }
          return res
            .status(415)
            .json({ error: err.message ?? "File upload rejected." });
        }
        next();
      });
    },
    async (req: any, res: any) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: "No file received." });
        }
        const originalName = req.file.originalname ?? "file";
        const safeName = originalName
          .replace(/[^a-zA-Z0-9._-]/g, "_")
          .substring(0, 80);
        const key = `email-attachments/${nanoid(12)}-${safeName}`;
        const { url } = await storagePut(
          key,
          req.file.buffer,
          req.file.mimetype
        );
        console.log(
          `[EmailAttachment] ✓ ${originalName} → ${key} (${req.file.size} bytes)`
        );
        return res.json({
          url,
          key,
          filename: originalName,
          mimeType: req.file.mimetype,
          size: req.file.size,
        });
      } catch (err: any) {
        console.error("[EmailAttachment] Error:", err);
        return res
          .status(500)
          .json({ error: err?.message ?? "Upload failed." });
      }
    }
  );
  // ─────────────────────────────────────────────────────────────────────────

  // ─── Bulk Lead Import ────────────────────────────────────────────────────
  registerLeadImportRoute(app);
  // ─────────────────────────────────────────────────────────────────────────

  // ─── Bulk Resume Parsing ────────────────────────────────────────────────────
  app.post("/api/resumes/parse-bulk", async (req: any, res: any) => {
    try {
      const { files } = req.body;
      if (!Array.isArray(files) || files.length === 0) {
        return res.status(400).json({ error: "No files provided" });
      }
      if (files.length > 100) {
        return res.status(400).json({ error: "Maximum 100 files allowed" });
      }

      const { parseResumesParallel } = await import("../resume-parser");
      const results = await parseResumesParallel(files);
      return res.json(results);
    } catch (err: any) {
      console.error("[ResumeParser] Error:", err);
      return res.status(500).json({ error: err?.message ?? "Parsing failed" });
    }
  });
  // ─────────────────────────────────────────────────────────────────────────

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    console.log(
      `WebSocket pipeline available at ws://localhost:${port}/api/ws/pipeline`
    );
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
