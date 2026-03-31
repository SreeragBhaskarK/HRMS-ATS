import { and, desc, eq, gte, inArray, like, lte, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "../drizzle/schema";
import {
  activityLogs,
  calendarEvents,
  callLogs,
  candidates,
  customers,
  InsertActivityLog,
  InsertCalendarEvent,
  InsertCallLog,
  InsertCandidate,
  InsertCustomer,
  InsertInvoice,
  InsertLead,
  InsertLeadStage,
  InsertMeeting,
  InsertNotification,
  InsertPayment,
  InsertRolePermission,
  InsertTask,
  InsertTrainingSession,
  InsertUser,
  invoices,
  leadStages,
  leads,
  leadTabDefinitions,
  leadNotes,
  noteMentions,
  noteReadStatus,
  leadAssignments,
  leadAttachments,
  leadFieldDefinitions,
  leadFieldValues,
  leadReminders,
  subscriptions,
  subscriptionInvoices,
  meetingAttendees,
  meetings,
  notifications,
  payments,
  rolePermissions,
  tasks,
  trainingSessions,
  users,
  InsertSubscription,
  InsertSubscriptionInvoice,
  InsertLeadFieldDefinition,
  InsertLeadFieldValue,
  InsertLeadAssignment,
  integrationSettings,
  InsertIntegrationSetting,
  resumeParsingLogs,
  resumeVersions,
  resumeAuditLogs,
  InsertResumeParsingLog,
  InsertResumeVersion,
  InsertResumeAuditLog,
  categories,
  statuses,
  backoutReasons,
  InsertCategory,
  InsertStatus,
  InsertBackoutReason,
  candidateJourney,
  recruitmentActivities,
  trainingActivities,
  marketingActivities,
  departmentActivityLog,
  InsertCandidateJourney,
  InsertRecruitmentActivity,
  InsertTrainingActivity,
  InsertMarketingActivity,
  InsertDepartmentActivityLog,
  leadEditLocks,
  leadChangeHistory,
  leadAssignmentHistory,
  InsertLeadEditLock,
  InsertLeadChangeHistory,
  InsertLeadAssignmentHistory,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { and, eq, gt, lt, desc } from "drizzle-orm";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && ENV.databaseUrl) {
    try {
      _db = drizzle(ENV.databaseUrl, { schema, mode: "default" });
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  type TextField = (typeof textFields)[number];
  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  };
  textFields.forEach(assignNullable);
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db
    .insert(users)
    .values(values)
    .onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);
  return result[0];
}

export async function getAllUsers(role?: string) {
  const db = await getDb();
  if (!db) return [];
  if (role) {
    return db
      .select()
      .from(users)
      .where(eq(users.role, role as any))
      .orderBy(desc(users.createdAt));
  }
  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0];
}

export async function updateUser(id: number, data: Partial<InsertUser>) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set(data).where(eq(users.id, id));
}

export async function deleteUser(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ isActive: false }).where(eq(users.id, id));
}

// ─── Role Permissions ─────────────────────────────────────────────────────────
export async function getRolePermissions(role?: string) {
  const db = await getDb();
  if (!db) return [];
  if (role) {
    return db
      .select()
      .from(rolePermissions)
      .where(eq(rolePermissions.role, role as any));
  }
  return db.select().from(rolePermissions);
}

export async function upsertRolePermission(data: InsertRolePermission) {
  const db = await getDb();
  if (!db) return;
  const existing = await db
    .select()
    .from(rolePermissions)
    .where(
      and(
        eq(rolePermissions.role, data.role),
        eq(rolePermissions.module, data.module)
      )
    )
    .limit(1);
  if (existing[0]) {
    await db
      .update(rolePermissions)
      .set({
        canView: data.canView,
        canCreate: data.canCreate,
        canEdit: data.canEdit,
        canDelete: data.canDelete,
      })
      .where(eq(rolePermissions.id, existing[0].id));
  } else {
    await db.insert(rolePermissions).values(data);
  }
}

// ─── Lead Stages ──────────────────────────────────────────────────────────────
export async function getLeadStages() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(leadStages).orderBy(leadStages.position);
}

export async function createLeadStage(data: InsertLeadStage) {
  const db = await getDb();
  if (!db) return;
  const result = await db.insert(leadStages).values(data);
  return result;
}

export async function updateLeadStage(
  id: number,
  data: Partial<InsertLeadStage>
) {
  const db = await getDb();
  if (!db) return;
  await db.update(leadStages).set(data).where(eq(leadStages.id, id));
}

export async function deleteLeadStage(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(leadStages).where(eq(leadStages.id, id));
}

// ─── Leads ────────────────────────────────────────────────────────────────────
export async function getLeads(filters?: {
  stageId?: number;
  assignedToId?: number;
  status?: string;
  search?: string;
  visibilityUserIds?: number[];
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.stageId) conditions.push(eq(leads.stageId, filters.stageId));
  if (filters?.assignedToId)
    conditions.push(eq(leads.assignedToId, filters.assignedToId));
  if (filters?.visibilityUserIds && filters.visibilityUserIds.length > 0) {
    conditions.push(inArray(leads.assignedToId, filters.visibilityUserIds));
  }
  if (filters?.status) conditions.push(eq(leads.status, filters.status as any));
  if (filters?.search) {
    conditions.push(
      or(
        like(leads.name, `%${filters.search}%`),
        like(leads.email, `%${filters.search}%`),
        like(leads.company, `%${filters.search}%`)
      )
    );
  }
  const query = db
    .select({
      lead: leads,
      stage: leadStages,
      assignedTo: { id: users.id, name: users.name, email: users.email },
    })
    .from(leads)
    .leftJoin(leadStages, eq(leads.stageId, leadStages.id))
    .leftJoin(users, eq(leads.assignedToId, users.id))
    .orderBy(desc(leads.createdAt));
  if (conditions.length > 0) {
    return query.where(and(...conditions));
  }
  return query;
}

export async function getLeadById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(leads)
    .leftJoin(leadStages, eq(leads.stageId, leadStages.id))
    .leftJoin(users, eq(leads.assignedToId, users.id))
    .where(eq(leads.id, id))
    .limit(1);

  if (!result[0]) return undefined;

  const row = result[0];
  return {
    ...row.leads,
    stage: row.lead_stages,
    assignedTo: row.users
      ? { id: row.users.id, name: row.users.name, email: row.users.email }
      : null,
  };
}

export async function createLead(data: InsertLead) {
  const db = await getDb();
  if (!db) return;
  const result = await db.insert(leads).values(data);
  return result;
}

export async function updateLead(id: number, data: Partial<InsertLead>) {
  const db = await getDb();
  if (!db) return;
  await db.update(leads).set(data).where(eq(leads.id, id));
}

export async function deleteLead(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(leads).where(eq(leads.id, id));
}

export async function getLeadsStats(visibilityUserIds?: number[]) {
  const db = await getDb();
  if (!db) return { total: 0, open: 0, won: 0, lost: 0, totalValue: 0 };
  const query = db
    .select({
      total: sql<number>`COUNT(*)`,
      open: sql<number>`SUM(CASE WHEN ${leads.status} = 'open' THEN 1 ELSE 0 END)`,
      won: sql<number>`SUM(CASE WHEN ${leads.status} = 'won' THEN 1 ELSE 0 END)`,
      lost: sql<number>`SUM(CASE WHEN ${leads.status} = 'lost' THEN 1 ELSE 0 END)`,
      totalValue: sql<number>`SUM(CASE WHEN ${leads.status} = 'open' THEN COALESCE(${leads.value}, 0) ELSE 0 END)`,
    })
    .from(leads);
  if (visibilityUserIds && visibilityUserIds.length > 0) {
    const result = await query.where(
      inArray(leads.assignedToId, visibilityUserIds)
    );
    return result[0] ?? { total: 0, open: 0, won: 0, lost: 0, totalValue: 0 };
  }
  const result = await query;
  return result[0] ?? { total: 0, open: 0, won: 0, lost: 0, totalValue: 0 };
}

// ─── Customers ────────────────────────────────────────────────────────────────
export async function getCustomers(filters?: {
  assignedTrainerId?: number;
  assignedStaffId?: number;
  search?: string;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.assignedTrainerId)
    conditions.push(eq(customers.assignedTrainerId, filters.assignedTrainerId));
  if (filters?.assignedStaffId)
    conditions.push(eq(customers.assignedStaffId, filters.assignedStaffId));
  if (filters?.search) {
    conditions.push(
      or(
        like(customers.name, `%${filters.search}%`),
        like(customers.email, `%${filters.search}%`),
        like(customers.company, `%${filters.search}%`)
      )
    );
  }
  const trainer = { id: users.id, name: users.name };
  const q = db
    .select({ customer: customers })
    .from(customers)
    .orderBy(desc(customers.createdAt));
  if (conditions.length > 0) return q.where(and(...conditions));
  return q;
}

export async function getCustomerById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);
  return result[0];
}

export async function getCustomerByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(customers)
    .where(eq(customers.userId, userId))
    .limit(1);
  return result[0];
}

export async function createCustomer(data: InsertCustomer) {
  const db = await getDb();
  if (!db) return;
  return db.insert(customers).values(data);
}

export async function updateCustomer(
  id: number,
  data: Partial<InsertCustomer>
) {
  const db = await getDb();
  if (!db) return;
  await db.update(customers).set(data).where(eq(customers.id, id));
}

export async function deleteCustomer(id: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(customers)
    .set({ isActive: false })
    .where(eq(customers.id, id));
}

export async function getCustomerStats() {
  const db = await getDb();
  if (!db) return { total: 0, active: 0, totalRevenue: 0 };
  const result = await db
    .select({
      total: sql<number>`COUNT(*)`,
      active: sql<number>`SUM(CASE WHEN ${customers.isActive} = 1 THEN 1 ELSE 0 END)`,
      totalRevenue: sql<number>`SUM(COALESCE(${customers.totalRevenue}, 0))`,
    })
    .from(customers);
  return result[0] ?? { total: 0, active: 0, totalRevenue: 0 };
}

// ─── Tasks ────────────────────────────────────────────────────────────────────
export async function getTasks(filters?: {
  assignedToId?: number;
  status?: string;
  leadId?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.assignedToId)
    conditions.push(eq(tasks.assignedToId, filters.assignedToId));
  if (filters?.status) conditions.push(eq(tasks.status, filters.status as any));
  if (filters?.leadId) conditions.push(eq(tasks.relatedLeadId, filters.leadId));
  const q = db.select().from(tasks).orderBy(desc(tasks.createdAt));
  if (conditions.length > 0) return q.where(and(...conditions));
  return q;
}

export async function createTask(data: InsertTask) {
  const db = await getDb();
  if (!db) return;
  return db.insert(tasks).values(data);
}

export async function updateTask(id: number, data: Partial<InsertTask>) {
  const db = await getDb();
  if (!db) return;
  await db.update(tasks).set(data).where(eq(tasks.id, id));
}

export async function deleteTask(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(tasks).where(eq(tasks.id, id));
}

// ──// ─── Meetings ─────────────────────────────────────────────────────
export async function getMeetings(filters?: {
  organizerId?: number;
  relatedCustomerId?: number;
  status?: string;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.organizerId)
    conditions.push(eq(meetings.organizerId, filters.organizerId));
  if (filters?.relatedCustomerId)
    conditions.push(eq(meetings.relatedCustomerId, filters.relatedCustomerId));
  if (filters?.status)
    conditions.push(eq(meetings.status, filters.status as any));
  const hostAlias = {
    id: users.id,
    name: users.name,
    email: users.email,
    role: users.role,
  };
  const q = db
    .select({ meeting: meetings, host: hostAlias })
    .from(meetings)
    .leftJoin(users, eq(meetings.organizerId, users.id))
    .orderBy(desc(meetings.startTime));
  const rows =
    conditions.length > 0 ? await q.where(and(...conditions)) : await q;
  // Add virtual scheduledAt = startTime, duration in minutes
  return rows.map(row => ({
    ...row,
    meeting: {
      ...row.meeting,
      scheduledAt: row.meeting.startTime,
      duration:
        row.meeting.startTime && row.meeting.endTime
          ? Math.round(
              (new Date(row.meeting.endTime).getTime() -
                new Date(row.meeting.startTime).getTime()) /
                60000
            )
          : 60,
    },
  }));
}

export async function getMeetingById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(meetings)
    .where(eq(meetings.id, id))
    .limit(1);
  return result[0];
}

export async function createMeeting(data: InsertMeeting) {
  const db = await getDb();
  if (!db) return;
  return db.insert(meetings).values(data);
}

export async function updateMeeting(id: number, data: Partial<InsertMeeting>) {
  const db = await getDb();
  if (!db) return;
  await db.update(meetings).set(data).where(eq(meetings.id, id));
}

export async function deleteMeeting(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(meetings).where(eq(meetings.id, id));
}

export async function getMeetingAttendees(meetingId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      attendee: meetingAttendees,
      user: { id: users.id, name: users.name, email: users.email },
    })
    .from(meetingAttendees)
    .leftJoin(users, eq(meetingAttendees.userId, users.id))
    .where(eq(meetingAttendees.meetingId, meetingId));
}

export async function addMeetingAttendee(meetingId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(meetingAttendees).values({ meetingId, userId });
}

// ─── Training Sessions ────────────────────────────────────────────────────────
export async function getTrainingSessions(filters?: {
  trainerId?: number;
  customerId?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.trainerId)
    conditions.push(eq(trainingSessions.trainerId, filters.trainerId));
  if (filters?.customerId)
    conditions.push(eq(trainingSessions.customerId, filters.customerId));
  const q = db
    .select()
    .from(trainingSessions)
    .orderBy(desc(trainingSessions.scheduledAt));
  if (conditions.length > 0) return q.where(and(...conditions));
  return q;
}

export async function createTrainingSession(data: InsertTrainingSession) {
  const db = await getDb();
  if (!db) return;
  return db.insert(trainingSessions).values(data);
}

export async function updateTrainingSession(
  id: number,
  data: Partial<InsertTrainingSession>
) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(trainingSessions)
    .set(data)
    .where(eq(trainingSessions.id, id));
}

export async function deleteTrainingSession(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(trainingSessions).where(eq(trainingSessions.id, id));
}

// ─── Invoices ─────────────────────────────────────────────────────────────────
export async function getInvoices(filters?: {
  customerId?: number;
  status?: string;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.customerId)
    conditions.push(eq(invoices.customerId, filters.customerId));
  if (filters?.status)
    conditions.push(eq(invoices.status, filters.status as any));
  const q = db
    .select({
      invoice: invoices,
      customer: {
        id: customers.id,
        name: customers.name,
        email: customers.email,
      },
    })
    .from(invoices)
    .leftJoin(customers, eq(invoices.customerId, customers.id))
    .orderBy(desc(invoices.createdAt));
  if (conditions.length > 0) return q.where(and(...conditions));
  return q;
}

export async function getInvoiceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select({
      invoice: invoices,
      customer: {
        id: customers.id,
        name: customers.name,
        email: customers.email,
      },
    })
    .from(invoices)
    .leftJoin(customers, eq(invoices.customerId, customers.id))
    .where(eq(invoices.id, id))
    .limit(1);
  return result[0];
}

export async function createInvoice(data: InsertInvoice) {
  const db = await getDb();
  if (!db) return;
  return db.insert(invoices).values(data);
}

export async function updateInvoice(id: number, data: Partial<InsertInvoice>) {
  const db = await getDb();
  if (!db) return;
  await db.update(invoices).set(data).where(eq(invoices.id, id));
}

export async function getRevenueStats() {
  const db = await getDb();
  if (!db)
    return {
      totalRevenue: 0,
      paidInvoices: 0,
      pendingRevenue: 0,
      overdueCount: 0,
    };
  const result = await db
    .select({
      totalRevenue: sql<number>`SUM(CASE WHEN ${invoices.status} = 'paid' THEN ${invoices.total} ELSE 0 END)`,
      paidInvoices: sql<number>`SUM(CASE WHEN ${invoices.status} = 'paid' THEN 1 ELSE 0 END)`,
      pendingRevenue: sql<number>`SUM(CASE WHEN ${invoices.status} IN ('sent','draft') THEN ${invoices.total} ELSE 0 END)`,
      overdueCount: sql<number>`SUM(CASE WHEN ${invoices.status} = 'overdue' THEN 1 ELSE 0 END)`,
    })
    .from(invoices);
  return (
    result[0] ?? {
      totalRevenue: 0,
      paidInvoices: 0,
      pendingRevenue: 0,
      overdueCount: 0,
    }
  );
}

// ─── Payments ─────────────────────────────────────────────────────────────────
export async function getPayments(filters?: {
  customerId?: number;
  invoiceId?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.customerId)
    conditions.push(eq(payments.customerId, filters.customerId));
  if (filters?.invoiceId)
    conditions.push(eq(payments.invoiceId, filters.invoiceId));
  const q = db.select().from(payments).orderBy(desc(payments.createdAt));
  if (conditions.length > 0) return q.where(and(...conditions));
  return q;
}

export async function createPayment(data: InsertPayment) {
  const db = await getDb();
  if (!db) return;
  return db.insert(payments).values(data);
}

export async function updatePayment(id: number, data: Partial<InsertPayment>) {
  const db = await getDb();
  if (!db) return;
  await db.update(payments).set(data).where(eq(payments.id, id));
}

// ─── Activity Logs ────────────────────────────────────────────────────────────
export async function createActivityLog(data: InsertActivityLog) {
  const db = await getDb();
  if (!db) return;
  await db.insert(activityLogs).values(data);
}

export async function getActivityLogs(filters?: {
  userId?: number;
  entityType?: string;
  limit?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.userId) conditions.push(eq(activityLogs.userId, filters.userId));
  if (filters?.entityType)
    conditions.push(eq(activityLogs.entityType, filters.entityType));
  const limit = filters?.limit ?? 50;
  const q = db
    .select({
      log: activityLogs,
      user: { id: users.id, name: users.name, email: users.email },
    })
    .from(activityLogs)
    .leftJoin(users, eq(activityLogs.userId, users.id))
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit);
  if (conditions.length > 0) return q.where(and(...conditions));
  return q;
}

// ─── Notifications ────────────────────────────────────────────────────────────
export async function createNotification(data: InsertNotification) {
  const db = await getDb();
  if (!db) return;
  await db.insert(notifications).values(data);
}

export async function getNotifications(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(50);
}

export async function markNotificationRead(id: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(eq(notifications.id, id));
}

export async function markAllNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(eq(notifications.userId, userId));
}

// ─── Call Logs ────────────────────────────────────────────────────────────────
export async function getCallLogs(filters?: {
  userId?: number;
  customerId?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.userId) conditions.push(eq(callLogs.userId, filters.userId));
  if (filters?.customerId)
    conditions.push(eq(callLogs.customerId, filters.customerId));
  const agentAlias = { id: users.id, name: users.name, email: users.email };
  const q = db
    .select({ call: callLogs, agent: agentAlias })
    .from(callLogs)
    .leftJoin(users, eq(callLogs.userId, users.id))
    .orderBy(desc(callLogs.calledAt));
  if (conditions.length > 0) return q.where(and(...conditions));
  return q;
}

export async function createCallLog(data: InsertCallLog) {
  const db = await getDb();
  if (!db) return;
  return db.insert(callLogs).values(data);
}

// ─── Calendar Events ──────────────────────────────────────────────────────────
export async function getCalendarEvents(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(calendarEvents)
    .where(eq(calendarEvents.userId, userId))
    .orderBy(desc(calendarEvents.startTime));
}

export async function upsertCalendarEvent(data: InsertCalendarEvent) {
  const db = await getDb();
  if (!db) return;
  if (data.googleEventId) {
    const existing = await db
      .select()
      .from(calendarEvents)
      .where(
        and(
          eq(calendarEvents.googleEventId, data.googleEventId),
          eq(calendarEvents.userId, data.userId)
        )
      )
      .limit(1);
    if (existing[0]) {
      await db
        .update(calendarEvents)
        .set(data)
        .where(eq(calendarEvents.id, existing[0].id));
      return;
    }
  }
  await db.insert(calendarEvents).values(data);
}

// ─── Lead Field Definitions ───────────────────────────────────────────────────

export async function getLeadFieldDefinitions(activeOnly = false) {
  const db = await getDb();
  if (!db) return [];
  const query = db.select().from(leadFieldDefinitions);
  if (activeOnly) {
    return query
      .where(eq(leadFieldDefinitions.isActive, true))
      .orderBy(leadFieldDefinitions.sortOrder);
  }
  return query.orderBy(leadFieldDefinitions.sortOrder);
}

export async function getLeadFieldDefinitionById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(leadFieldDefinitions)
    .where(eq(leadFieldDefinitions.id, id))
    .limit(1);
  return result[0];
}

export async function createLeadFieldDefinition(
  data: InsertLeadFieldDefinition
) {
  const db = await getDb();
  if (!db) return;
  return db.insert(leadFieldDefinitions).values(data);
}

export async function updateLeadFieldDefinition(
  id: number,
  data: Partial<InsertLeadFieldDefinition>
) {
  const db = await getDb();
  if (!db) return;
  return db
    .update(leadFieldDefinitions)
    .set(data)
    .where(eq(leadFieldDefinitions.id, id));
}

export async function deleteLeadFieldDefinition(id: number) {
  const db = await getDb();
  if (!db) return;
  return db.delete(leadFieldDefinitions).where(eq(leadFieldDefinitions.id, id));
}

// ─── Lead Field Values ────────────────────────────────────────────────────────
export async function getLeadFieldValues(leadId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: leadFieldValues.id,
      leadId: leadFieldValues.leadId,
      fieldDefinitionId: leadFieldValues.fieldDefinitionId,
      value: leadFieldValues.value,
      fieldDef: {
        id: leadFieldDefinitions.id,
        name: leadFieldDefinitions.name,
        label: leadFieldDefinitions.label,
        fieldType: leadFieldDefinitions.fieldType,
        options: leadFieldDefinitions.options,
        isRequired: leadFieldDefinitions.isRequired,
        sortOrder: leadFieldDefinitions.sortOrder,
      },
    })
    .from(leadFieldValues)
    .leftJoin(
      leadFieldDefinitions,
      eq(leadFieldValues.fieldDefinitionId, leadFieldDefinitions.id)
    )
    .where(eq(leadFieldValues.leadId, leadId))
    .orderBy(leadFieldDefinitions.sortOrder);
}

export async function upsertLeadFieldValue(
  leadId: number,
  fieldDefinitionId: number,
  value: string | null
) {
  const db = await getDb();
  if (!db) return;
  const existing = await db
    .select()
    .from(leadFieldValues)
    .where(
      and(
        eq(leadFieldValues.leadId, leadId),
        eq(leadFieldValues.fieldDefinitionId, fieldDefinitionId)
      )
    )
    .limit(1);
  if (existing[0]) {
    await db
      .update(leadFieldValues)
      .set({ value })
      .where(eq(leadFieldValues.id, existing[0].id));
  } else {
    await db
      .insert(leadFieldValues)
      .values({ leadId, fieldDefinitionId, value });
  }
}

export async function deleteLeadFieldValues(leadId: number) {
  const db = await getDb();
  if (!db) return;
  return db.delete(leadFieldValues).where(eq(leadFieldValues.leadId, leadId));
}

// ─── Lead Assignments ─────────────────────────────────────────────────────────
export async function getLeadAssignments(leadId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: leadAssignments.id,
      leadId: leadAssignments.leadId,
      userId: leadAssignments.userId,
      assignmentRole: leadAssignments.assignmentRole,
      assignedAt: leadAssignments.assignedAt,
      user: {
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(leadAssignments)
    .leftJoin(users, eq(leadAssignments.userId, users.id))
    .where(eq(leadAssignments.leadId, leadId));
}

export async function setLeadAssignments(
  leadId: number,
  assignments: Array<{ userId: number; assignmentRole: string }>
) {
  const db = await getDb();
  if (!db) return;
  // Delete existing assignments for this lead
  await db.delete(leadAssignments).where(eq(leadAssignments.leadId, leadId));
  // Insert new assignments
  if (assignments.length > 0) {
    await db.insert(leadAssignments).values(
      assignments.map(a => ({
        leadId,
        userId: a.userId,
        assignmentRole: a.assignmentRole as any,
      }))
    );
  }
}

export async function getLeadsByAssignedUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({ leadId: leadAssignments.leadId })
    .from(leadAssignments)
    .where(eq(leadAssignments.userId, userId));
}

// ─── Staff Creation (direct insert with openId placeholder) ──────────────────
export async function createStaffUser(data: {
  name: string;
  email: string;
  phone?: string;
  role: "admin" | "staff" | "trainer" | "customer";
}) {
  const db = await getDb();
  if (!db) return;
  // Create a placeholder openId so the user can be found when they log in via OAuth
  const openId = `manual_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const result = await db.insert(users).values({
    openId,
    name: data.name,
    email: data.email,
    phone: data.phone,
    role: data.role,
    loginMethod: "manual",
    isActive: true,
    lastSignedIn: new Date(),
  });
  return result;
}

// ─── Lead Tab Definitions ─────────────────────────────────────────────────────
export async function getLeadTabs() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(leadTabDefinitions)
    .orderBy(leadTabDefinitions.sortOrder);
}

export async function upsertLeadTab(data: {
  id?: number;
  label: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  visibleToRoles: string[];
}) {
  const db = await getDb();
  if (!db) return;
  if (data.id) {
    await db
      .update(leadTabDefinitions)
      .set({
        label: data.label,
        icon: data.icon,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
        visibleToRoles: data.visibleToRoles,
      })
      .where(eq(leadTabDefinitions.id, data.id));
  } else {
    await db
      .insert(leadTabDefinitions)
      .values({
        label: data.label,
        icon: data.icon,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
        visibleToRoles: data.visibleToRoles,
      });
  }
}

export async function deleteLeadTab(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(leadTabDefinitions).where(eq(leadTabDefinitions.id, id));
}

// ─── Lead Notes ───────────────────────────────────────────────────────────────
export async function getLeadNotes(leadId: number) {
  const db = await getDb();
  if (!db) return [];
  const notes = await db
    .select({
      id: leadNotes.id,
      leadId: leadNotes.leadId,
      content: leadNotes.content,
      createdAt: leadNotes.createdAt,
      updatedAt: leadNotes.updatedAt,
      authorId: leadNotes.authorId,
      authorName: users.name,
      authorEmail: users.email,
    })
    .from(leadNotes)
    .leftJoin(users, eq(leadNotes.authorId, users.id))
    .where(eq(leadNotes.leadId, leadId))
    .orderBy(leadNotes.createdAt);
  return notes;
}

export async function createLeadNote(data: {
  leadId: number;
  authorId: number;
  content: string;
}) {
  const db = await getDb();
  if (!db) return null;
  const [result] = await db.insert(leadNotes).values(data).$returningId();
  return result;
}

export async function updateLeadNote(id: number, content: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(leadNotes).set({ content }).where(eq(leadNotes.id, id));
}

export async function deleteLeadNote(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(leadNotes).where(eq(leadNotes.id, id));
}

// ─── Note Read Status ─────────────────────────────────────────────────────────
export async function deliverNoteToUsers(noteId: number, userIds: number[]) {
  const db = await getDb();
  if (!db) return;
  if (userIds.length === 0) return;
  const rows = userIds.map(userId => ({ noteId, userId }));
  await db
    .insert(noteReadStatus)
    .values(rows)
    .onDuplicateKeyUpdate({ set: { noteId } });
}

export async function markNoteSeen(noteId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(noteReadStatus)
    .set({ seenAt: new Date() })
    .where(
      and(eq(noteReadStatus.noteId, noteId), eq(noteReadStatus.userId, userId))
    );
}

export async function getNoteReadStatus(noteId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      userId: noteReadStatus.userId,
      userName: users.name,
      deliveredAt: noteReadStatus.deliveredAt,
      seenAt: noteReadStatus.seenAt,
    })
    .from(noteReadStatus)
    .leftJoin(users, eq(noteReadStatus.userId, users.id))
    .where(eq(noteReadStatus.noteId, noteId));
}

// Get note read status with role-based access control
// Admin can see all, users can only see their own notes
export async function getNoteReadStatusWithAccess(
  noteId: number,
  userId: number,
  userRole: string
) {
  const db = await getDb();
  if (!db) return [];

  // Get the note to check ownership
  const note = await db
    .select()
    .from(leadNotes)
    .where(eq(leadNotes.id, noteId));
  if (!note || note.length === 0) return [];

  // Admin can see all read status, users can only see their own notes
  if (userRole !== "admin" && note[0].authorId !== userId) {
    return [];
  }

  return db
    .select({
      userId: noteReadStatus.userId,
      userName: users.name,
      deliveredAt: noteReadStatus.deliveredAt,
      seenAt: noteReadStatus.seenAt,
    })
    .from(noteReadStatus)
    .leftJoin(users, eq(noteReadStatus.userId, users.id))
    .where(eq(noteReadStatus.noteId, noteId));
}

// ─── Note Mentions ────────────────────────────────────────────────────────────
export async function createNoteMentions(noteId: number, userIds: number[]) {
  const db = await getDb();
  if (!db) return;
  if (userIds.length === 0) return;
  const rows = userIds.map(userId => ({ noteId, userId }));
  await db.insert(noteMentions).values(rows);
}

// ─── Lead Attachments ─────────────────────────────────────────────────────────
export async function getLeadAttachments(leadId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: leadAttachments.id,
      leadId: leadAttachments.leadId,
      filename: leadAttachments.filename,
      fileUrl: leadAttachments.fileUrl,
      fileKey: leadAttachments.fileKey,
      mimeType: leadAttachments.mimeType,
      fileSize: leadAttachments.fileSize,
      createdAt: leadAttachments.createdAt,
      uploaderId: leadAttachments.uploaderId,
      uploaderName: users.name,
    })
    .from(leadAttachments)
    .leftJoin(users, eq(leadAttachments.uploaderId, users.id))
    .where(eq(leadAttachments.leadId, leadId))
    .orderBy(leadAttachments.createdAt);
}

export async function createLeadAttachment(data: {
  leadId: number;
  uploaderId: number;
  filename: string;
  fileUrl: string;
  fileKey: string;
  mimeType: string;
  fileSize: number;
}) {
  const db = await getDb();
  if (!db) return null;
  const [result] = await db.insert(leadAttachments).values(data).$returningId();
  return result;
}

export async function deleteLeadAttachment(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(leadAttachments).where(eq(leadAttachments.id, id));
}

// ─── Lead Reminders ───────────────────────────────────────────────────────────
export async function getLeadReminders(leadId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: leadReminders.id,
      leadId: leadReminders.leadId,
      title: leadReminders.title,
      description: leadReminders.description,
      dueAt: leadReminders.dueAt,
      isCompleted: leadReminders.isCompleted,
      notified: leadReminders.notified,
      createdAt: leadReminders.createdAt,
      createdBy: leadReminders.createdBy,
      creatorName: users.name,
    })
    .from(leadReminders)
    .leftJoin(users, eq(leadReminders.createdBy, users.id))
    .where(eq(leadReminders.leadId, leadId))
    .orderBy(leadReminders.dueAt);
}

export async function createLeadReminder(data: {
  leadId: number;
  createdBy: number;
  title: string;
  description?: string;
  dueAt: Date;
}) {
  const db = await getDb();
  if (!db) return null;
  const [result] = await db.insert(leadReminders).values(data).$returningId();
  return result;
}

export async function updateLeadReminder(
  id: number,
  data: {
    title?: string;
    description?: string;
    dueAt?: Date;
    isCompleted?: boolean;
  }
) {
  const db = await getDb();
  if (!db) return;
  await db.update(leadReminders).set(data).where(eq(leadReminders.id, id));
}

export async function deleteLeadReminder(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(leadReminders).where(eq(leadReminders.id, id));
}

// ─── Lead Activity Panel (unified timeline) ───────────────────────────────────
export async function getLeadActivityTimeline(leadId: number) {
  const db = await getDb();
  if (!db) return [];

  const [
    notesData,
    meetingsData,
    callsData,
    attachmentsData,
    remindersData,
    logsData,
  ] = await Promise.all([
    db
      .select({
        id: leadNotes.id,
        content: leadNotes.content,
        createdAt: leadNotes.createdAt,
        authorName: users.name,
      })
      .from(leadNotes)
      .leftJoin(users, eq(leadNotes.authorId, users.id))
      .where(eq(leadNotes.leadId, leadId)),
    db
      .select({
        id: meetings.id,
        title: meetings.title,
        startTime: meetings.startTime,
        status: meetings.status,
        meetingType: meetings.meetingType,
        zoomJoinUrl: meetings.zoomJoinUrl,
      })
      .from(meetings)
      .where(eq(meetings.relatedLeadId, leadId)),
    db
      .select({
        id: callLogs.id,
        phoneNumber: callLogs.phoneNumber,
        direction: callLogs.direction,
        duration: callLogs.duration,
        status: callLogs.status,
        createdAt: callLogs.createdAt,
      })
      .from(callLogs)
      .where(eq(callLogs.leadId, leadId)),
    db
      .select({
        id: leadAttachments.id,
        filename: leadAttachments.filename,
        fileUrl: leadAttachments.fileUrl,
        mimeType: leadAttachments.mimeType,
        createdAt: leadAttachments.createdAt,
        uploaderName: users.name,
      })
      .from(leadAttachments)
      .leftJoin(users, eq(leadAttachments.uploaderId, users.id))
      .where(eq(leadAttachments.leadId, leadId)),
    db
      .select({
        id: leadReminders.id,
        title: leadReminders.title,
        dueAt: leadReminders.dueAt,
        isCompleted: leadReminders.isCompleted,
        creatorName: users.name,
      })
      .from(leadReminders)
      .leftJoin(users, eq(leadReminders.createdBy, users.id))
      .where(eq(leadReminders.leadId, leadId)),
    db
      .select({
        id: activityLogs.id,
        action: activityLogs.action,
        description: activityLogs.description,
        createdAt: activityLogs.createdAt,
        userName: users.name,
      })
      .from(activityLogs)
      .leftJoin(users, eq(activityLogs.userId, users.id))
      .where(
        and(
          eq(activityLogs.entityType, "lead"),
          eq(activityLogs.entityId, leadId)
        )
      )
      .limit(50),
  ]);

  const timeline: Array<{
    type: string;
    id: number;
    timestamp: Date;
    data: Record<string, unknown>;
  }> = [];

  notesData.forEach(n =>
    timeline.push({
      type: "note",
      id: n.id,
      timestamp: n.createdAt,
      data: n as unknown as Record<string, unknown>,
    })
  );
  meetingsData.forEach(m =>
    timeline.push({
      type: "meeting",
      id: m.id,
      timestamp: m.startTime,
      data: m as unknown as Record<string, unknown>,
    })
  );
  callsData.forEach(c =>
    timeline.push({
      type: "call",
      id: c.id,
      timestamp: c.createdAt,
      data: c as unknown as Record<string, unknown>,
    })
  );
  attachmentsData.forEach(a =>
    timeline.push({
      type: "attachment",
      id: a.id,
      timestamp: a.createdAt,
      data: a as unknown as Record<string, unknown>,
    })
  );
  remindersData.forEach(r =>
    timeline.push({
      type: "reminder",
      id: r.id,
      timestamp: r.dueAt,
      data: r as unknown as Record<string, unknown>,
    })
  );
  logsData.forEach(l =>
    timeline.push({
      type: "activity",
      id: l.id,
      timestamp: l.createdAt,
      data: l as unknown as Record<string, unknown>,
    })
  );

  return timeline.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

export async function getSubscriptions(customerId?: number) {
  const db = await getDb();
  if (!db) return [];
  const q = db
    .select({
      sub: subscriptions,
      customerName: customers.name,
      customerEmail: customers.email,
    })
    .from(subscriptions)
    .leftJoin(customers, eq(subscriptions.customerId, customers.id));
  if (customerId) return q.where(eq(subscriptions.customerId, customerId));
  return q;
}

export async function getSubscriptionById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select({
      sub: subscriptions,
      customerName: customers.name,
      customerEmail: customers.email,
    })
    .from(subscriptions)
    .leftJoin(customers, eq(subscriptions.customerId, customers.id))
    .where(eq(subscriptions.id, id))
    .limit(1);
  return result[0];
}

export async function createSubscription(data: InsertSubscription) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(subscriptions).values(data);
  return result;
}

export async function updateSubscription(
  id: number,
  data: Partial<InsertSubscription>
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(subscriptions).set(data).where(eq(subscriptions.id, id));
}

export async function deleteSubscription(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(subscriptions).where(eq(subscriptions.id, id));
}

export async function getSubscriptionInvoices(
  subscriptionId?: number,
  customerId?: number
) {
  const db = await getDb();
  if (!db) return [];
  let q = db
    .select({
      inv: subscriptionInvoices,
      customerName: customers.name,
    })
    .from(subscriptionInvoices)
    .leftJoin(customers, eq(subscriptionInvoices.customerId, customers.id))
    .$dynamic();
  if (subscriptionId)
    q = q.where(eq(subscriptionInvoices.subscriptionId, subscriptionId));
  else if (customerId)
    q = q.where(eq(subscriptionInvoices.customerId, customerId));
  return q.orderBy(desc(subscriptionInvoices.dueDate));
}

export async function createSubscriptionInvoice(
  data: InsertSubscriptionInvoice
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(subscriptionInvoices).values(data);
  return result;
}

export async function updateSubscriptionInvoice(
  id: number,
  data: Partial<InsertSubscriptionInvoice>
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db
    .update(subscriptionInvoices)
    .set(data)
    .where(eq(subscriptionInvoices.id, id));
}

export async function recordSubscriptionPayment(
  subscriptionId: number,
  amountCents: number,
  invoiceId: number
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db
    .update(subscriptionInvoices)
    .set({ status: "paid", paidAt: new Date() })
    .where(eq(subscriptionInvoices.id, invoiceId));
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.id, subscriptionId))
    .limit(1);
  if (sub) {
    const newPaid = sub.paidAmount + amountCents;
    const newRemaining = Math.max(0, sub.remainingBalance - amountCents);
    const nextDue = sub.nextDueDate ? new Date(sub.nextDueDate) : new Date();
    nextDue.setMonth(nextDue.getMonth() + 1);
    await db
      .update(subscriptions)
      .set({
        paidAmount: newPaid,
        remainingBalance: newRemaining,
        nextDueDate: nextDue,
      })
      .where(eq(subscriptions.id, subscriptionId));
  }
}

export async function getRecruiterPerformanceReport(
  fromDate?: Date,
  toDate?: Date,
  recruiterId?: number
) {
  const db = await getDb();
  if (!db) return [];
  let assignQ = db
    .select({
      userId: leadAssignments.userId,
      leadId: leadAssignments.leadId,
      userName: users.name,
    })
    .from(leadAssignments)
    .leftJoin(users, eq(leadAssignments.userId, users.id))
    .where(eq(leadAssignments.assignmentRole, "recruiter"))
    .$dynamic();
  if (recruiterId)
    assignQ = assignQ.where(eq(leadAssignments.userId, recruiterId));
  const assignments = await assignQ;
  const stages = await db
    .select()
    .from(leadStages)
    .orderBy(leadStages.position);
  let leadsQ = db
    .select({
      id: leads.id,
      stageId: leads.stageId,
      createdAt: leads.createdAt,
    })
    .from(leads)
    .$dynamic();
  if (fromDate) leadsQ = leadsQ.where(gte(leads.createdAt, fromDate));
  if (toDate) leadsQ = leadsQ.where(lte(leads.createdAt, toDate));
  const allLeads = await leadsQ;
  const leadsMap = new Map(allLeads.map(l => [l.id, l]));
  const recruiterMap = new Map<
    number,
    { name: string; stageCounts: Map<number, number>; total: number }
  >();
  for (const a of assignments) {
    if (!a.userId) continue;
    const lead = leadsMap.get(a.leadId);
    if (!lead) continue;
    if (!recruiterMap.has(a.userId))
      recruiterMap.set(a.userId, {
        name: a.userName ?? "Unknown",
        stageCounts: new Map(),
        total: 0,
      });
    const rec = recruiterMap.get(a.userId)!;
    rec.stageCounts.set(
      lead.stageId ?? 0,
      (rec.stageCounts.get(lead.stageId ?? 0) ?? 0) + 1
    );
    rec.total++;
  }
  return Array.from(recruiterMap.entries()).map(([userId, rec]) => ({
    userId,
    name: rec.name,
    total: rec.total,
    stages: stages.map(s => ({
      stageId: s.id,
      stageName: s.name,
      count: rec.stageCounts.get(s.id ?? 0) ?? 0,
    })),
  }));
}

export async function getConversionReport(
  fromDate?: Date,
  toDate?: Date,
  recruiterId?: number
) {
  const db = await getDb();
  if (!db) return [];
  const wonStages = await db
    .select({ id: leadStages.id })
    .from(leadStages)
    .where(eq(leadStages.name, "Won"));
  const wonStageIds = wonStages.map(s => s.id);
  let assignQ = db
    .select({
      userId: leadAssignments.userId,
      leadId: leadAssignments.leadId,
      userName: users.name,
    })
    .from(leadAssignments)
    .leftJoin(users, eq(leadAssignments.userId, users.id))
    .where(eq(leadAssignments.assignmentRole, "recruiter"))
    .$dynamic();
  if (recruiterId)
    assignQ = assignQ.where(eq(leadAssignments.userId, recruiterId));
  const assignments = await assignQ;
  let leadsQ = db
    .select({
      id: leads.id,
      stageId: leads.stageId,
      createdAt: leads.createdAt,
    })
    .from(leads)
    .$dynamic();
  if (fromDate) leadsQ = leadsQ.where(gte(leads.createdAt, fromDate));
  if (toDate) leadsQ = leadsQ.where(lte(leads.createdAt, toDate));
  const allLeads = await leadsQ;
  const leadsMap = new Map(allLeads.map(l => [l.id, l]));
  const recruiterMap = new Map<
    number,
    { name: string; worked: number; converted: number }
  >();
  for (const a of assignments) {
    if (!a.userId) continue;
    const lead = leadsMap.get(a.leadId);
    if (!lead) continue;
    if (!recruiterMap.has(a.userId))
      recruiterMap.set(a.userId, {
        name: a.userName ?? "Unknown",
        worked: 0,
        converted: 0,
      });
    const rec = recruiterMap.get(a.userId)!;
    rec.worked++;
    if (lead.stageId !== null && wonStageIds.includes(lead.stageId))
      rec.converted++;
  }
  return Array.from(recruiterMap.entries()).map(([userId, rec]) => ({
    userId,
    name: rec.name,
    leadsWorked: rec.worked,
    converted: rec.converted,
    conversionRate:
      rec.worked > 0 ? Math.round((rec.converted / rec.worked) * 100) : 0,
  }));
}

export async function getMonthlyRevenueReport(year: number, month: number) {
  const db = await getDb();
  if (!db)
    return {
      totalInvoiced: 0,
      collected: 0,
      pending: 0,
      overdue: 0,
      activeCustomers: 0,
      invoices: [],
    };
  const startOfMonth = new Date(year, month - 1, 1);
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  const invoicesData = await db
    .select({ inv: subscriptionInvoices, customerName: customers.name })
    .from(subscriptionInvoices)
    .leftJoin(customers, eq(subscriptionInvoices.customerId, customers.id))
    .where(
      and(
        gte(subscriptionInvoices.dueDate, startOfMonth),
        lte(subscriptionInvoices.dueDate, endOfMonth)
      )
    );
  const totalInvoiced = invoicesData.reduce((s, r) => s + r.inv.amount, 0);
  const collected = invoicesData
    .filter(r => r.inv.status === "paid")
    .reduce((s, r) => s + r.inv.amount, 0);
  const pending = invoicesData
    .filter(r => r.inv.status === "pending")
    .reduce((s, r) => s + r.inv.amount, 0);
  const overdue = invoicesData
    .filter(r => r.inv.status === "overdue")
    .reduce((s, r) => s + r.inv.amount, 0);
  const activeCustomerIds = new Set(invoicesData.map(r => r.inv.customerId));
  return {
    totalInvoiced,
    collected,
    pending,
    overdue,
    activeCustomers: activeCustomerIds.size,
    invoices: invoicesData.map(r => ({
      ...r.inv,
      customerName: r.customerName,
    })),
  };
}

export async function getRevenueForecast() {
  const db = await getDb();
  if (!db) return [];
  const activeSubs = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.status, "active"));
  const monthlyTotal = activeSubs.reduce((s, sub) => s + sub.monthlyAmount, 0);
  const now = new Date();
  return [0, 1, 2].map(offset => {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return {
      month: d.toLocaleString("default", { month: "long", year: "numeric" }),
      forecast: monthlyTotal,
      activeSubscriptions: activeSubs.length,
    };
  });
}

export async function getFinancialDashboardStats() {
  const db = await getDb();
  if (!db)
    return {
      mtdRevenue: 0,
      activeSubscriptions: 0,
      overdueAmount: 0,
      overdueCount: 0,
      forecast3m: 0,
      conversionRate: 0,
    };
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const [mtdData, activeSubs, overdueData, totalLeads, wonLeads] =
    await Promise.all([
      db
        .select({ amount: subscriptionInvoices.amount })
        .from(subscriptionInvoices)
        .where(
          and(
            eq(subscriptionInvoices.status, "paid"),
            gte(subscriptionInvoices.paidAt, startOfMonth)
          )
        ),
      db
        .select({ monthlyAmount: subscriptions.monthlyAmount })
        .from(subscriptions)
        .where(eq(subscriptions.status, "active")),
      db
        .select({ amount: subscriptionInvoices.amount })
        .from(subscriptionInvoices)
        .where(eq(subscriptionInvoices.status, "overdue")),
      db.select({ id: leads.id }).from(leads),
      db
        .select({ id: leads.id })
        .from(leads)
        .leftJoin(leadStages, eq(leads.stageId, leadStages.id))
        .where(eq(leadStages.name, "Won")),
    ]);
  const mtdRevenue = mtdData.reduce((s, r) => s + r.amount, 0);
  const forecast3m = activeSubs.reduce((s, r) => s + r.monthlyAmount, 0) * 3;
  const overdueAmount = overdueData.reduce((s, r) => s + r.amount, 0);
  const conversionRate =
    totalLeads.length > 0
      ? Math.round((wonLeads.length / totalLeads.length) * 100)
      : 0;
  return {
    mtdRevenue,
    activeSubscriptions: activeSubs.length,
    overdueAmount,
    overdueCount: overdueData.length,
    forecast3m,
    conversionRate,
  };
}

// ─── ATS Candidates ───────────────────────────────────────────────────────────
export async function getCandidates(filters?: {
  status?: string;
  search?: string;
  skip?: number;
  take?: number;
}) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];
  if (filters?.status)
    conditions.push(eq(candidates.status, filters.status as any));
  if (filters?.search) {
    conditions.push(
      or(
        like(candidates.fullName, `%${filters.search}%`),
        like(candidates.email, `%${filters.search}%`),
        like(candidates.currentCompany, `%${filters.search}%`)
      )
    );
  }

  let query: any = db
    .select({
      id: candidates.id,
      fullName: candidates.fullName,
      email: candidates.email,
      phone: candidates.phone,
      location: candidates.location,
      currentTitle: candidates.currentTitle,
      currentCompany: candidates.currentCompany,
      status: candidates.status,
      yearsExperience: candidates.yearsExperience,
      skills: candidates.skills,
      expectedSalary: candidates.expectedSalary,
      availability: candidates.availability,
      degree: candidates.degree,
      university: candidates.university,
      graduationYear: candidates.graduationYear,
      resumeUrl: candidates.resumeUrl,
      resumeKey: candidates.resumeKey,
      source: candidates.source,
      screeningNotes: candidates.screeningNotes,
      createdAt: candidates.createdAt,
      convertedToLeadId: candidates.convertedToLeadId,
      convertedBy: candidates.convertedBy,
    })
    .from(candidates)
    .orderBy(desc(candidates.createdAt));

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  if (filters?.skip) query = query.offset(filters.skip);
  if (filters?.take) query = query.limit(filters.take);

  return await query;
}

export async function getCandidateById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select({
      candidate: candidates,
      convertedToLead: leads,
      convertedBy: { id: users.id, name: users.name, email: users.email },
    })
    .from(candidates)
    .leftJoin(leads, eq(candidates.convertedToLeadId, leads.id))
    .leftJoin(users, eq(candidates.convertedBy, users.id))
    .where(eq(candidates.id, id))
    .limit(1);

  return result[0];
}

export async function createCandidate(data: InsertCandidate) {
  const db = await getDb();
  if (!db) return;
  const result = await db.insert(candidates).values(data);
  return result;
}

export async function updateCandidate(
  id: number,
  data: Partial<InsertCandidate>
) {
  const db = await getDb();
  if (!db) return;
  await db.update(candidates).set(data).where(eq(candidates.id, id));
}

export async function deleteCandidate(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(candidates).where(eq(candidates.id, id));
}

export async function getCandidateStats() {
  const db = await getDb();
  if (!db)
    return { total: 0, screening: 0, interview: 0, offer: 0, converted: 0 };

  const result = await db
    .select({
      total: sql<number>`COUNT(*)`,
      screening: sql<number>`SUM(CASE WHEN ${candidates.status} = 'screening' THEN 1 ELSE 0 END)`,
      interview: sql<number>`SUM(CASE WHEN ${candidates.status} = 'interview' THEN 1 ELSE 0 END)`,
      offer: sql<number>`SUM(CASE WHEN ${candidates.status} = 'offer' THEN 1 ELSE 0 END)`,
      converted: sql<number>`SUM(CASE WHEN ${candidates.status} = 'converted' THEN 1 ELSE 0 END)`,
    })
    .from(candidates);

  return (
    result[0] ?? {
      total: 0,
      screening: 0,
      interview: 0,
      offer: 0,
      converted: 0,
    }
  );
}

export async function convertCandidateToLead(
  candidateId: number,
  leadId: number,
  userId: number
) {
  const db = await getDb();
  if (!db) return;

  await db
    .update(candidates)
    .set({
      status: "converted",
      convertedToLeadId: leadId,
      convertedAt: new Date(),
      convertedBy: userId,
    })
    .where(eq(candidates.id, candidateId));
}

// ─── Integration Settings ─────────────────────────────────────────────────────
export async function getIntegrationSettings(
  integrationName: string
): Promise<InsertIntegrationSetting | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(integrationSettings)
    .where(eq(integrationSettings.integrationName, integrationName))
    .limit(1);

  return result[0] ?? null;
}

export async function updateIntegrationSettings(
  integrationName: string,
  encryptedConfig: string,
  userId: number
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const existing = await getIntegrationSettings(integrationName);

  if (existing) {
    await db
      .update(integrationSettings)
      .set({
        encryptedConfig,
        lastUpdatedBy: userId,
        updatedAt: new Date(),
      })
      .where(eq(integrationSettings.integrationName, integrationName));
  } else {
    await db.insert(integrationSettings).values({
      integrationName,
      encryptedConfig,
      lastUpdatedBy: userId,
      isActive: true,
    });
  }
}

export async function getAllIntegrationSettings(): Promise<
  InsertIntegrationSetting[]
> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(integrationSettings);
}

// ─── Resume Parsing Logs & Analytics ──────────────────────────────────────────
export async function logResumeParsing(data: InsertResumeParsingLog) {
  const db = await getDb();
  if (!db) return;
  return db.insert(resumeParsingLogs).values(data);
}

export async function getResumeParsingAnalytics() {
  const db = await getDb();
  if (!db) return null;

  const logs = await db
    .select()
    .from(resumeParsingLogs)
    .orderBy(desc(resumeParsingLogs.createdAt));

  if (logs.length === 0) {
    return {
      totalAttempts: 0,
      successRate: 0,
      partialRate: 0,
      failureRate: 0,
      averageAccuracy: 0,
      averageParsingTime: 0,
      fileTypeDistribution: {},
      fieldExtractionStats: {},
      recentErrors: [],
      trendData: [],
    };
  }

  // Calculate success rates
  const successful = logs.filter(l => l.parsingStatus === "success").length;
  const partial = logs.filter(l => l.parsingStatus === "partial").length;
  const failed = logs.filter(l => l.parsingStatus === "failed").length;
  const total = logs.length;

  // Calculate field extraction statistics
  const fieldStats: Record<string, { extracted: number; total: number }> = {};
  logs.forEach(log => {
    if (log.fieldsExtracted) {
      Object.entries(log.fieldsExtracted).forEach(([field, extracted]) => {
        if (!fieldStats[field]) fieldStats[field] = { extracted: 0, total: 0 };
        fieldStats[field].total++;
        if (extracted) fieldStats[field].extracted++;
      });
    }
  });

  // File type distribution
  const fileTypeDistribution: Record<string, number> = {};
  logs.forEach(log => {
    fileTypeDistribution[log.fileType] =
      (fileTypeDistribution[log.fileType] || 0) + 1;
  });

  // Average accuracy
  const totalAccuracy = logs.reduce(
    (sum, log) => sum + Number(log.extractionAccuracy),
    0
  );
  const averageAccuracy = logs.length > 0 ? totalAccuracy / logs.length : 0;

  // Average parsing time
  const totalTime = logs.reduce((sum, log) => sum + log.parsingDuration, 0);
  const averageParsingTime = logs.length > 0 ? totalTime / logs.length : 0;

  // Recent errors
  const recentErrors = logs
    .filter(l => l.parsingStatus === "failed" && l.errorMessage)
    .slice(0, 10)
    .map(l => ({
      fileName: l.fileName,
      error: l.errorMessage,
      timestamp: l.createdAt,
    }));

  // Trend data (last 30 days)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const trendData = logs
    .filter(l => l.createdAt >= thirtyDaysAgo)
    .reduce(
      (acc, log) => {
        const date = log.createdAt.toISOString().split("T")[0];
        if (!acc[date]) acc[date] = { success: 0, partial: 0, failed: 0 };
        acc[date][log.parsingStatus]++;
        return acc;
      },
      {} as Record<string, { success: number; partial: number; failed: number }>
    );

  return {
    totalAttempts: total,
    successRate: (successful / total) * 100,
    partialRate: (partial / total) * 100,
    failureRate: (failed / total) * 100,
    averageAccuracy: Math.round(averageAccuracy * 100) / 100,
    averageParsingTime: Math.round(averageParsingTime),
    fileTypeDistribution,
    fieldExtractionStats: Object.fromEntries(
      Object.entries(fieldStats).map(([field, stats]) => [
        field,
        Math.round((stats.extracted / stats.total) * 100),
      ])
    ),
    recentErrors,
    trendData,
  };
}

export async function createResumeVersion(data: InsertResumeVersion) {
  const db = await getDb();
  if (!db) return;
  return db.insert(resumeVersions).values(data);
}

export async function getResumeVersions(leadId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(resumeVersions)
    .where(eq(resumeVersions.leadId, leadId))
    .orderBy(desc(resumeVersions.versionNumber));
}

export async function createResumeAuditLog(data: InsertResumeAuditLog) {
  const db = await getDb();
  if (!db) return;
  return db.insert(resumeAuditLogs).values(data);
}

export async function getResumeAuditLogs(leadId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(resumeAuditLogs)
    .where(eq(resumeAuditLogs.leadId, leadId))
    .orderBy(desc(resumeAuditLogs.timestamp));
}

// ─── Workflow Management (Categories, Statuses, Reasons) ──────────────────────

// Categories
export async function getCategories() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(sql`categories`)
    .orderBy(sql`position ASC`);
}

export async function getCategoriesWithStatuses() {
  const db = await getDb();
  if (!db) return [];
  const categories = await db
    .select()
    .from(sql`categories`)
    .orderBy(sql`position ASC`);
  const statuses = await db
    .select()
    .from(sql`statuses`)
    .orderBy(sql`position ASC`);

  return categories.map((cat: any) => ({
    ...cat,
    statuses: statuses.filter((s: any) => s.categoryId === cat.id),
  }));
}

export async function createCategory(name: string) {
  const db = await getDb();
  if (!db) return null;
  const maxPosition = await db
    .select({ max: sql`MAX(position)` })
    .from(sql`categories`);
  const position = (maxPosition[0]?.max ?? -1) + 1;
  return db.insert(sql`categories`).values({ name, position });
}

export async function updateCategory(id: number, name: string) {
  const db = await getDb();
  if (!db) return;
  return db
    .update(sql`categories`)
    .set({ name, updatedAt: new Date() })
    .where(sql`id = ${id}`);
}

export async function deleteCategory(id: number) {
  const db = await getDb();
  if (!db) return;
  return db.delete(sql`categories`).where(sql`id = ${id}`);
}

export async function reorderCategories(
  items: Array<{ id: number; position: number }>
) {
  const db = await getDb();
  if (!db) return;
  for (const item of items) {
    await db
      .update(sql`categories`)
      .set({ position: item.position })
      .where(sql`id = ${item.id}`);
  }
}

export async function getCategoryLeadsCount(categoryId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db
    .select({ count: sql`COUNT(*) as count` })
    .from(sql`leads`)
    .where(sql`categoryId = ${categoryId}`);
  return result[0]?.count ?? 0;
}

// Statuses
export async function getStatuses() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(sql`statuses`)
    .orderBy(sql`categoryId ASC, position ASC`);
}

export async function getStatusesByCategory(categoryId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(sql`statuses`)
    .where(sql`categoryId = ${categoryId}`)
    .orderBy(sql`position ASC`);
}

export async function createStatus(
  name: string,
  categoryId: number,
  color: string = "#3B82F6"
) {
  const db = await getDb();
  if (!db) return null;
  const maxPosition = await db
    .select({ max: sql`MAX(position)` })
    .from(sql`statuses`)
    .where(sql`categoryId = ${categoryId}`);
  const position = (maxPosition[0]?.max ?? -1) + 1;
  return db.insert(sql`statuses`).values({ name, categoryId, position, color });
}

export async function updateStatus(id: number, name: string, color: string) {
  const db = await getDb();
  if (!db) return;
  return db
    .update(sql`statuses`)
    .set({ name, color, updatedAt: new Date() })
    .where(sql`id = ${id}`);
}

export async function deleteStatus(id: number) {
  const db = await getDb();
  if (!db) return;
  return db.delete(sql`statuses`).where(sql`id = ${id}`);
}

export async function reorderStatuses(
  items: Array<{ id: number; position: number }>
) {
  const db = await getDb();
  if (!db) return;
  for (const item of items) {
    await db
      .update(sql`statuses`)
      .set({ position: item.position })
      .where(sql`id = ${item.id}`);
  }
}

export async function getStatusLeadsCount(statusId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db
    .select({ count: sql`COUNT(*) as count` })
    .from(sql`leads`)
    .where(sql`statusId = ${statusId}`);
  return result[0]?.count ?? 0;
}

// Backout Reasons
export async function getBackoutReasons() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(sql`backout_reasons`)
    .orderBy(sql`position ASC`);
}

export async function createBackoutReason(name: string) {
  const db = await getDb();
  if (!db) return null;
  const maxPosition = await db
    .select({ max: sql`MAX(position)` })
    .from(sql`backout_reasons`);
  const position = (maxPosition[0]?.max ?? -1) + 1;
  return db.insert(sql`backout_reasons`).values({ name, position });
}

export async function updateBackoutReason(id: number, name: string) {
  const db = await getDb();
  if (!db) return;
  return db
    .update(sql`backout_reasons`)
    .set({ name, updatedAt: new Date() })
    .where(sql`id = ${id}`);
}

export async function deleteBackoutReason(id: number) {
  const db = await getDb();
  if (!db) return;
  return db.delete(sql`backout_reasons`).where(sql`id = ${id}`);
}

export async function reorderBackoutReasons(
  items: Array<{ id: number; position: number }>
) {
  const db = await getDb();
  if (!db) return;
  for (const item of items) {
    await db
      .update(sql`backout_reasons`)
      .set({ position: item.position })
      .where(sql`id = ${item.id}`);
  }
}

// Workflow Validation Helpers
export async function getLeadsCountByCategory(categoryId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.query.leads.findMany({
    where: sql`categoryId = ${categoryId}`,
    columns: { id: true },
  });
  return result.length;
}

export async function getLeadsCountByStatus(statusId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.query.leads.findMany({
    where: sql`statusId = ${statusId}`,
    columns: { id: true },
  });
  return result.length;
}

export async function getLeadsCountByBackoutReason(reasonId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.query.leads.findMany({
    where: sql`backoutReasonId = ${reasonId}`,
    columns: { id: true },
  });
  return result.length;
}

// ─── Multi-Department Pipeline Helpers ────────────────────────────────────────

export async function createCandidateJourney(data: InsertCandidateJourney) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(candidateJourney).values(data);
  return result;
}

export async function getCandidateJourneyById(id: number) {
  const db = await getDb();
  if (!db) return null;
  return db.query.candidateJourney.findFirst({
    where: eq(candidateJourney.id, id),
  });
}

export async function getCandidateJourneyByCandidate(candidateId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.query.candidateJourney.findMany({
    where: eq(candidateJourney.candidateId, candidateId),
    orderBy: desc(candidateJourney.createdAt),
  });
}

export async function updateCandidateJourney(
  id: number,
  data: Partial<InsertCandidateJourney>
) {
  const db = await getDb();
  if (!db) return null;
  return db
    .update(candidateJourney)
    .set(data)
    .where(eq(candidateJourney.id, id));
}

export async function logRecruitmentActivity(data: InsertRecruitmentActivity) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(recruitmentActivities).values(data);
}

export async function getRecruitmentActivities(candidateJourneyId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.query.recruitmentActivities.findMany({
    where: eq(recruitmentActivities.candidateJourneyId, candidateJourneyId),
    orderBy: desc(recruitmentActivities.createdAt),
  });
}

export async function logTrainingActivity(data: InsertTrainingActivity) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(trainingActivities).values(data);
}

export async function getTrainingActivities(candidateJourneyId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.query.trainingActivities.findMany({
    where: eq(trainingActivities.candidateJourneyId, candidateJourneyId),
    orderBy: desc(trainingActivities.createdAt),
  });
}

export async function logMarketingActivity(data: InsertMarketingActivity) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(marketingActivities).values(data);
}

export async function getMarketingActivities(candidateJourneyId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.query.marketingActivities.findMany({
    where: eq(marketingActivities.candidateJourneyId, candidateJourneyId),
    orderBy: desc(marketingActivities.createdAt),
  });
}

export async function logDepartmentActivity(data: InsertDepartmentActivityLog) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(departmentActivityLog).values(data);
}

export async function getDepartmentActivityLog(candidateJourneyId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.query.departmentActivityLog.findMany({
    where: eq(departmentActivityLog.candidateJourneyId, candidateJourneyId),
    orderBy: desc(departmentActivityLog.createdAt),
  });
}

export async function getRecruitmentMetrics(
  startDate: Date,
  endDate: Date,
  agentId?: number
) {
  const db = await getDb();
  if (!db) return null;

  const whereClause = agentId
    ? and(
        gte(recruitmentActivities.createdAt, startDate),
        lte(recruitmentActivities.createdAt, endDate),
        eq(recruitmentActivities.agentId, agentId)
      )
    : and(
        gte(recruitmentActivities.createdAt, startDate),
        lte(recruitmentActivities.createdAt, endDate)
      );

  const activities = await db.query.recruitmentActivities.findMany({
    where: whereClause,
  });

  const totalActivities = activities.length;
  const byType = activities.reduce((acc: Record<string, number>, act) => {
    acc[act.activityType] = (acc[act.activityType] || 0) + 1;
    return acc;
  }, {});

  return {
    totalActivities,
    byType,
    averageDuration:
      activities.length > 0
        ? activities.reduce((sum, act) => sum + (act.duration || 0), 0) /
          activities.length
        : 0,
  };
}

export async function getTrainingMetrics(
  startDate: Date,
  endDate: Date,
  trainerId?: number
) {
  const db = await getDb();
  if (!db) return null;

  const whereClause = trainerId
    ? and(
        gte(trainingActivities.createdAt, startDate),
        lte(trainingActivities.createdAt, endDate),
        eq(trainingActivities.trainerId, trainerId)
      )
    : and(
        gte(trainingActivities.createdAt, startDate),
        lte(trainingActivities.createdAt, endDate)
      );

  const activities = await db.query.trainingActivities.findMany({
    where: whereClause,
  });

  const byStatus = activities.reduce((acc: Record<string, number>, act) => {
    acc[act.completionStatus] = (acc[act.completionStatus] || 0) + 1;
    return acc;
  }, {});

  const completedActivities = activities.filter(
    a => a.completionStatus === "completed"
  );
  const avgScore =
    completedActivities.length > 0
      ? completedActivities.reduce(
          (sum, act) => sum + parseFloat(act.score?.toString() || "0"),
          0
        ) / completedActivities.length
      : 0;

  return {
    totalActivities: activities.length,
    byStatus,
    completionRate:
      activities.length > 0
        ? (completedActivities.length / activities.length) * 100
        : 0,
    averageScore: avgScore,
  };
}

export async function getMarketingMetrics(
  startDate: Date,
  endDate: Date,
  shift?: "day" | "night",
  agentId?: number
) {
  const db = await getDb();
  if (!db) return null;

  const conditions = [
    gte(marketingActivities.createdAt, startDate),
    lte(marketingActivities.createdAt, endDate),
  ];

  if (shift) conditions.push(eq(marketingActivities.shift, shift));
  if (agentId) conditions.push(eq(marketingActivities.agentId, agentId));

  const activities = await db.query.marketingActivities.findMany({
    where: and(...conditions),
  });

  const byOutcome = activities.reduce((acc: Record<string, number>, act) => {
    acc[act.outcome] = (acc[act.outcome] || 0) + 1;
    return acc;
  }, {});

  const successfulPlacements = activities.filter(
    a => a.outcome === "success"
  ).length;
  const totalSalary = activities
    .filter(a => a.salary)
    .reduce((sum, act) => sum + parseFloat(act.salary?.toString() || "0"), 0);

  return {
    totalActivities: activities.length,
    byOutcome,
    placementRate:
      activities.length > 0
        ? (successfulPlacements / activities.length) * 100
        : 0,
    totalSalary,
    averageSalary: activities.length > 0 ? totalSalary / activities.length : 0,
  };
}

export async function getCandidateJourneyTimeline(candidateId: number) {
  const db = await getDb();
  if (!db) return [];

  const journey = await db.query.candidateJourney.findMany({
    where: eq(candidateJourney.candidateId, candidateId),
  });

  if (!journey.length) return [];

  const result = [];

  for (const j of journey) {
    // Get recruitment activities
    const recruitment = await db.query.recruitmentActivities.findMany({
      where: eq(recruitmentActivities.candidateJourneyId, j.id),
      orderBy: desc(recruitmentActivities.createdAt),
    });

    // Get training activities
    const training = await db.query.trainingActivities.findMany({
      where: eq(trainingActivities.candidateJourneyId, j.id),
      orderBy: desc(trainingActivities.createdAt),
    });

    // Get marketing activities
    const marketing = await db.query.marketingActivities.findMany({
      where: eq(marketingActivities.candidateJourneyId, j.id),
      orderBy: desc(marketingActivities.createdAt),
    });

    result.push({
      journey: j,
      recruitment,
      training,
      marketing,
    });
  }

  return result;
}

// ─── Lead Edit Locks (Collaborative Editing) ──────────────────────────────────

export async function acquireEditLock(
  leadId: number,
  userId: number,
  durationMinutes: number = 30
): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  try {
    // Check if someone else has the lock
    const existingLock = await db.query.leadEditLocks.findFirst({
      where: and(
        eq(leadEditLocks.leadId, leadId),
        gt(leadEditLocks.expiresAt, new Date())
      ),
    });

    if (existingLock && existingLock.userId !== userId) {
      return false; // Someone else has the lock
    }

    // Release old lock if exists
    if (existingLock && existingLock.userId === userId) {
      await db
        .delete(leadEditLocks)
        .where(eq(leadEditLocks.id, existingLock.id));
    }

    // Create new lock
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);
    await db.insert(leadEditLocks).values({
      leadId,
      userId,
      expiresAt,
    });

    return true;
  } catch (error) {
    console.error("[DB] Failed to acquire edit lock:", error);
    return false;
  }
}

export async function releaseEditLock(
  leadId: number,
  userId: number
): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  try {
    const result = await db
      .delete(leadEditLocks)
      .where(
        and(eq(leadEditLocks.leadId, leadId), eq(leadEditLocks.userId, userId))
      );
    return true;
  } catch (error) {
    console.error("[DB] Failed to release edit lock:", error);
    return false;
  }
}

export async function getEditLock(leadId: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    const lock = await db.query.leadEditLocks.findFirst({
      where: and(
        eq(leadEditLocks.leadId, leadId),
        gt(leadEditLocks.expiresAt, new Date())
      ),
    });

    if (lock) {
      const user = await db.query.users.findFirst({
        where: eq(users.id, lock.userId),
      });
      return { ...lock, user };
    }
    return lock || null;
  } catch (error) {
    console.error("[DB] Failed to get edit lock:", error);
    return null;
  }
}

export async function updateLockHeartbeat(
  leadId: number,
  userId: number
): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  try {
    await db
      .update(leadEditLocks)
      .set({ lastHeartbeat: new Date() })
      .where(
        and(eq(leadEditLocks.leadId, leadId), eq(leadEditLocks.userId, userId))
      );
    return true;
  } catch (error) {
    console.error("[DB] Failed to update lock heartbeat:", error);
    return false;
  }
}

// ─── Lead Change History ──────────────────────────────────────────────────────
export async function recordFieldChange(
  leadId: number,
  userId: number,
  fieldName: string,
  oldValue: any,
  newValue: any,
  changeType:
    | "field_edit"
    | "assignment_added"
    | "assignment_removed"
    | "assignment_role_changed" = "field_edit",
  metadata?: any
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(leadChangeHistory).values({
      leadId,
      userId,
      fieldName,
      oldValue: oldValue ? JSON.stringify(oldValue) : null,
      newValue: newValue ? JSON.stringify(newValue) : null,
      changeType,
      metadata: metadata ? metadata : null,
    });
  } catch (error) {
    console.error("[DB] Failed to record field change:", error);
  }
}

export async function getLeadChangeHistory(leadId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];

  try {
    const history = await db.query.leadChangeHistory.findMany({
      where: eq(leadChangeHistory.leadId, leadId),
      orderBy: desc(leadChangeHistory.changedAt),
      limit,
    });
    return history;
  } catch (error) {
    console.error("[DB] Failed to get change history:", error);
    return [];
  }
}

// ─── Lead Assignment History ──────────────────────────────────────────────────
export async function recordAssignmentChange(
  leadId: number,
  userId: number,
  action: "assigned" | "unassigned" | "role_changed",
  role?: string,
  previousRole?: string,
  assignedBy?: number
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(leadAssignmentHistory).values({
      leadId,
      userId,
      action,
      role: (role as any) || null,
      previousRole: (previousRole as any) || null,
      assignedBy: assignedBy || null,
    });
  } catch (error) {
    console.error("[DB] Failed to record assignment change:", error);
  }
}

export async function getLeadAssignmentHistory(
  leadId: number,
  limit: number = 50
) {
  const db = await getDb();
  if (!db) return [];

  try {
    const history = await db.query.leadAssignmentHistory.findMany({
      where: eq(leadAssignmentHistory.leadId, leadId),
      orderBy: desc(leadAssignmentHistory.changedAt),
      limit,
    });
    return history;
  } catch (error) {
    console.error("[DB] Failed to get assignment history:", error);
    return [];
  }
}

export async function getLeadFullHistory(leadId: number) {
  const db = await getDb();
  if (!db) return { changes: [], assignments: [] };

  try {
    const [changes, assignments] = await Promise.all([
      getLeadChangeHistory(leadId, 100),
      getLeadAssignmentHistory(leadId, 100),
    ]);

    return { changes, assignments };
  } catch (error) {
    console.error("[DB] Failed to get full history:", error);
    return { changes: [], assignments: [] };
  }
}

// Clean up expired locks (should be called periodically)
export async function cleanupExpiredLocks(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  try {
    const result = await db
      .delete(leadEditLocks)
      .where(lt(leadEditLocks.expiresAt, new Date()));
    return 0; // Drizzle doesn't return count, but query succeeded
  } catch (error) {
    console.error("[DB] Failed to cleanup expired locks:", error);
    return 0;
  }
}
