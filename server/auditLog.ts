import { getDb } from "./db";
import { sql } from "drizzle-orm";

export type AuditAction = 
  | "bulk_assign_team_members"
  | "assign_manager"
  | "role_change"
  | "manager_reassignment"
  | "user_created"
  | "user_updated"
  | "user_deleted"
  | "team_created"
  | "team_updated"
  | "team_deleted";

export type AuditEntityType = 
  | "user"
  | "team"
  | "team_member"
  | "role"
  | "manager";

export interface AuditLogEntry {
  userId: number;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId?: number;
  entityName?: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Log an activity to the audit log table
 */
export async function logAudit(entry: AuditLogEntry): Promise<void> {
  try {
    const db = await getDb();
    
    await db.execute(
      sql`
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          entity_name,
          changes,
          ip_address,
          user_agent,
          created_at
        ) VALUES (
          ${entry.userId},
          ${entry.action},
          ${entry.entityType},
          ${entry.entityId || null},
          ${entry.entityName || null},
          ${entry.changes ? JSON.stringify(entry.changes) : null},
          ${entry.ipAddress || null},
          ${entry.userAgent || null},
          NOW()
        )
      `
    );
  } catch (error) {
    console.error("Failed to log audit entry:", error);
    // Don't throw - audit logging should not break the main operation
  }
}

/**
 * Get audit logs with filtering
 */
export async function getAuditLogs(filters?: {
  userId?: number;
  action?: AuditAction;
  entityType?: AuditEntityType;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<any[]> {
  try {
    const db = await getDb();
    
    let query = "SELECT * FROM audit_logs WHERE 1=1";
    const params: any[] = [];

    if (filters?.userId) {
      query += " AND user_id = ?";
      params.push(filters.userId);
    }

    if (filters?.action) {
      query += " AND action = ?";
      params.push(filters.action);
    }

    if (filters?.entityType) {
      query += " AND entity_type = ?";
      params.push(filters.entityType);
    }

    if (filters?.startDate) {
      query += " AND created_at >= ?";
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      query += " AND created_at <= ?";
      params.push(filters.endDate);
    }

    query += " ORDER BY created_at DESC";

    if (filters?.limit) {
      query += " LIMIT ?";
      params.push(filters.limit);
      
      if (filters?.offset) {
        query += " OFFSET ?";
        params.push(filters.offset);
      }
    }

    const result = await db.execute(sql.raw(query, params));
    return result as any[];
  } catch (error) {
    console.error("Failed to get audit logs:", error);
    return [];
  }
}

/**
 * Get audit log count for pagination
 */
export async function getAuditLogCount(filters?: {
  userId?: number;
  action?: AuditAction;
  entityType?: AuditEntityType;
  startDate?: Date;
  endDate?: Date;
}): Promise<number> {
  try {
    const db = await getDb();
    
    let query = "SELECT COUNT(*) as count FROM audit_logs WHERE 1=1";
    const params: any[] = [];

    if (filters?.userId) {
      query += " AND user_id = ?";
      params.push(filters.userId);
    }

    if (filters?.action) {
      query += " AND action = ?";
      params.push(filters.action);
    }

    if (filters?.entityType) {
      query += " AND entity_type = ?";
      params.push(filters.entityType);
    }

    if (filters?.startDate) {
      query += " AND created_at >= ?";
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      query += " AND created_at <= ?";
      params.push(filters.endDate);
    }

    const result = await db.execute(sql.raw(query, params));
    return (result as any[])[0]?.count || 0;
  } catch (error) {
    console.error("Failed to get audit log count:", error);
    return 0;
  }
}

/**
 * Clean up old audit logs (older than specified days)
 */
export async function cleanupOldAuditLogs(daysToKeep: number = 90): Promise<number> {
  try {
    const db = await getDb();
    
    const result = await db.execute(
      sql`
        DELETE FROM audit_logs 
        WHERE created_at < DATE_SUB(NOW(), INTERVAL ${daysToKeep} DAY)
      `
    );
    
    return (result as any).affectedRows || 0;
  } catch (error) {
    console.error("Failed to cleanup audit logs:", error);
    return 0;
  }
}

/**
 * Helper to log team assignment activity
 */
export async function logTeamAssignment(
  userId: number,
  assignedUserId: number,
  assignedUserName: string,
  managerId: number,
  managerName: string,
  previousManagerId?: number
): Promise<void> {
  await logAudit({
    userId,
    action: "assign_manager",
    entityType: "user",
    entityId: assignedUserId,
    entityName: assignedUserName,
    changes: {
      assignedTo: managerName,
      previousManager: previousManagerId ? `Manager #${previousManagerId}` : "Unassigned",
      newManager: managerName,
    },
  });
}

/**
 * Helper to log bulk assignment activity
 */
export async function logBulkAssignment(
  userId: number,
  assignmentCount: number,
  successCount: number,
  failureCount: number
): Promise<void> {
  await logAudit({
    userId,
    action: "bulk_assign_team_members",
    entityType: "team_member",
    changes: {
      total: assignmentCount,
      successful: successCount,
      failed: failureCount,
    },
  });
}

/**
 * Helper to log role change activity
 */
export async function logRoleChange(
  userId: number,
  targetUserId: number,
  targetUserName: string,
  previousRole: string,
  newRole: string
): Promise<void> {
  await logAudit({
    userId,
    action: "role_change",
    entityType: "role",
    entityId: targetUserId,
    entityName: targetUserName,
    changes: {
      previousRole,
      newRole,
    },
  });
}
