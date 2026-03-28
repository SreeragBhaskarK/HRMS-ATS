import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq, like, and, or } from "drizzle-orm";

export interface UserFilters {
  search?: string;
  role?: string;
  department?: string;
  isActive?: boolean;
  limit?: number;
  offset?: number;
}

export async function listUsers(filters: UserFilters) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  const conditions = [];

  if (filters.search) {
    conditions.push(
      or(
        like(users.name, `%${filters.search}%`),
        like(users.email, `%${filters.search}%`)
      )
    );
  }

  if (filters.role) {
    conditions.push(eq(users.role, filters.role as any));
  }

  if (filters.department) {
    conditions.push(eq(users.department, filters.department));
  }

  if (filters.isActive !== undefined) {
    conditions.push(eq(users.isActive, filters.isActive));
  }

  const query = db.select().from(users);
  
  if (conditions.length > 0) {
    query.where(and(...conditions));
  }

  const limit = filters.limit || 50;
  const offset = filters.offset || 0;

  return query.limit(limit).offset(offset);
}

export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0] || null;
}

export async function createUser(userData: {
  name: string;
  email: string;
  role: string;
  department?: string;
  managerId?: number;
  teamLeadId?: number;
  inTraining?: boolean;
  trainingProgram?: string;
  trainingStartDate?: Date;
  trainingEndDate?: Date;
  isActive?: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  const result = await db.insert(users).values({
    name: userData.name,
    email: userData.email,
    role: userData.role as any,
    department: userData.department,
    managerId: userData.managerId,
    teamLeadId: userData.teamLeadId,
    inTraining: userData.inTraining || false,
    trainingProgram: userData.trainingProgram,
    trainingStartDate: userData.trainingStartDate,
    trainingEndDate: userData.trainingEndDate,
    isActive: userData.isActive !== false,
    openId: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });

  return result;
}

export async function updateUser(userId: number, updates: any) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  const result = await db.update(users)
    .set(updates)
    .where(eq(users.id, userId));

  return result;
}

export async function deleteUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  // Soft delete - set isActive to false
  return await db.update(users)
    .set({ isActive: false })
    .where(eq(users.id, userId));
}

export async function changeUserStatus(userId: number, isActive: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  return await db.update(users)
    .set({ isActive })
    .where(eq(users.id, userId));
}

export async function bulkChangeStatus(userIds: number[], isActive: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  // Update all users in the list
  for (const userId of userIds) {
    await db.update(users)
      .set({ isActive })
      .where(eq(users.id, userId));
  }

  return { success: true, count: userIds.length };
}

export async function bulkChangeRole(userIds: number[], role: string) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  for (const userId of userIds) {
    await db.update(users)
      .set({ role: role as any })
      .where(eq(users.id, userId));
  }

  return { success: true, count: userIds.length };
}

export async function bulkDelete(userIds: number[]) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  // Soft delete - set isActive to false for all
  for (const userId of userIds) {
    await db.update(users)
      .set({ isActive: false })
      .where(eq(users.id, userId));
  }

  return { success: true, count: userIds.length };
}

export async function getUsersByDepartment(department: string) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  return await db.select().from(users)
    .where(and(
      eq(users.department, department),
      eq(users.isActive, true)
    ));
}

export async function getUsersByTeamLead(teamLeadId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  return await db.select().from(users)
    .where(and(
      eq(users.teamLeadId, teamLeadId),
      eq(users.isActive, true)
    ));
}

export async function getUsersByManager(managerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  return await db.select().from(users)
    .where(and(
      eq(users.managerId, managerId),
      eq(users.isActive, true)
    ));
}

export async function getTeamLeads() {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  return await db.select().from(users)
    .where(and(
      eq(users.role, "team_lead"),
      eq(users.isActive, true)
    ));
}

export async function getManagers() {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  return await db.select().from(users)
    .where(and(
      eq(users.role, "manager"),
      eq(users.isActive, true)
    ));
}

export async function getUsersInTraining() {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");

  return await db.select().from(users)
    .where(and(
      eq(users.inTraining, true),
      eq(users.isActive, true)
    ));
}
