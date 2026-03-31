import crypto from "crypto";

// Use a fixed encryption key from environment or generate from JWT_SECRET
const ENCRYPTION_KEY =
  process.env.JWT_SECRET || "default-key-change-in-production";

// Derive a 32-byte key from the JWT_SECRET
function getEncryptionKey(): Buffer {
  return crypto.createHash("sha256").update(ENCRYPTION_KEY).digest();
}

/**
 * Encrypt sensitive data (API keys, secrets) using AES-256-GCM
 * Returns encrypted data as base64 string with IV and auth tag
 */
export function encryptData(data: Record<string, string>): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const jsonString = JSON.stringify(data);
  let encrypted = cipher.update(jsonString, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  // Combine IV + encrypted data + auth tag and encode as base64
  const combined = Buffer.concat([iv, Buffer.from(encrypted, "hex"), authTag]);
  return combined.toString("base64");
}

/**
 * Decrypt sensitive data using AES-256-GCM
 * Expects encrypted data in base64 format with IV and auth tag
 */
export function decryptData(encryptedBase64: string): Record<string, string> {
  const key = getEncryptionKey();
  const combined = Buffer.from(encryptedBase64, "base64");

  // Extract IV (first 16 bytes), auth tag (last 16 bytes), and encrypted data
  const iv = combined.slice(0, 16);
  const authTag = combined.slice(-16);
  const encrypted = combined.slice(16, -16).toString("hex");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return JSON.parse(decrypted);
}
