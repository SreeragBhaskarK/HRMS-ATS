/**
 * Cleanup Job: Remove expired edit locks
 *
 * This job runs periodically to clean up edit locks that have expired.
 * Expired locks are automatically removed to prevent stale locks from blocking editing.
 *
 * Schedule: Every 5 minutes
 */

import { cleanupExpiredLocks } from "../db";

export async function runCleanupExpiredLocks() {
  try {
    const count = await cleanupExpiredLocks();
    console.log(`[Cleanup] Removed expired edit locks`);
    return { success: true };
  } catch (error) {
    console.error("[Cleanup] Failed to cleanup expired locks:", error);
    return { success: false, error: String(error) };
  }
}

// Schedule the cleanup job to run every 5 minutes
if (process.env.NODE_ENV !== "test") {
  setInterval(
    () => {
      runCleanupExpiredLocks().catch(err =>
        console.error("[Cleanup] Unhandled error in cleanup job:", err)
      );
    },
    5 * 60 * 1000
  ); // 5 minutes
}
