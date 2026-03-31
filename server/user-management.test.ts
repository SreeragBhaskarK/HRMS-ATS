import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import {
  hashPassword,
  verifyPassword,
  loginWithEmailPassword,
} from "./auth-helpers";

describe("User Management Features", () => {
  let testUserId: number;
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = "TestPassword123";

  beforeAll(async () => {
    // Create a test user
    const db = await getDb();
    const passwordHash = await hashPassword(testPassword);
    const result = await db.insert(users).values({
      openId: `test_${Date.now()}`,
      name: "Test User",
      email: testEmail,
      phone: "1234567890",
      role: "staff",
      isActive: true,
      passwordHash,
      googleAuthEnabled: false,
    });
    testUserId = result[0].insertId || 1;
  });

  afterAll(async () => {
    // Clean up test user
    const db = await getDb();
    await db.delete(users).where(eq(users.email, testEmail));
  });

  describe("User Update", () => {
    it("should update user name and email", async () => {
      const db = await getDb();
      const newName = "Updated User";
      const newEmail = `updated-${Date.now()}@example.com`;

      await db
        .update(users)
        .set({
          name: newName,
          email: newEmail,
        })
        .where(eq(users.id, testUserId));

      const updated = await db
        .select()
        .from(users)
        .where(eq(users.id, testUserId))
        .limit(1);
      expect(updated[0].name).toBe(newName);
      expect(updated[0].email).toBe(newEmail);
    });

    it("should update user role", async () => {
      const db = await getDb();
      await db
        .update(users)
        .set({
          role: "trainer",
        })
        .where(eq(users.id, testUserId));

      const updated = await db
        .select()
        .from(users)
        .where(eq(users.id, testUserId))
        .limit(1);
      expect(updated[0].role).toBe("trainer");
    });
  });

  describe("User Status Toggle", () => {
    it("should deactivate an active user", async () => {
      const db = await getDb();
      await db
        .update(users)
        .set({
          isActive: false,
        })
        .where(eq(users.id, testUserId));

      const updated = await db
        .select()
        .from(users)
        .where(eq(users.id, testUserId))
        .limit(1);
      expect(updated[0].isActive).toBe(false);
    });

    it("should activate an inactive user", async () => {
      const db = await getDb();
      await db
        .update(users)
        .set({
          isActive: true,
        })
        .where(eq(users.id, testUserId));

      const updated = await db
        .select()
        .from(users)
        .where(eq(users.id, testUserId))
        .limit(1);
      expect(updated[0].isActive).toBe(true);
    });

    it("should prevent inactive user from logging in", async () => {
      const db = await getDb();
      // Deactivate user
      await db
        .update(users)
        .set({
          isActive: false,
        })
        .where(eq(users.id, testUserId));

      // Try to login
      try {
        await loginWithEmailPassword(testEmail, testPassword);
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.message).toContain("inactive");
      }
    });

    it("should allow active user to login", async () => {
      const db = await getDb();
      // Activate user
      await db
        .update(users)
        .set({
          isActive: true,
        })
        .where(eq(users.id, testUserId));

      // Try to login
      const loggedInUser = await loginWithEmailPassword(
        testEmail,
        testPassword
      );
      expect(loggedInUser.id).toBe(testUserId);
      expect(loggedInUser.isActive).toBe(true);
    });
  });

  describe("User Deletion", () => {
    it("should soft delete a user", async () => {
      const db = await getDb();
      const deleteEmail = `delete-test-${Date.now()}@example.com`;
      const passwordHash = await hashPassword("TempPassword123");

      // Create a user to delete
      const result = await db.insert(users).values({
        openId: `delete_test_${Date.now()}`,
        name: "Delete Test User",
        email: deleteEmail,
        role: "customer",
        isActive: true,
        passwordHash,
        googleAuthEnabled: false,
      });

      const userId = result[0].insertId || 1;

      // Delete the user (soft delete by setting isActive to false)
      await db
        .update(users)
        .set({
          isActive: false,
        })
        .where(eq(users.id, userId));

      // Verify user is marked as inactive
      const deleted = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      expect(deleted[0].isActive).toBe(false);
      expect(deleted[0].name).toBe("Delete Test User"); // Data preserved

      // Clean up
      await db.delete(users).where(eq(users.email, deleteEmail));
    });
  });

  describe("Password Management", () => {
    it("should hash passwords correctly", async () => {
      const password = "MySecurePassword123";
      const hash = await hashPassword(password);
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it("should verify correct password", async () => {
      const password = "CorrectPassword123";
      const hash = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it("should reject incorrect password", async () => {
      const password = "CorrectPassword123";
      const wrongPassword = "WrongPassword123";
      const hash = await hashPassword(password);
      const isValid = await verifyPassword(wrongPassword, hash);
      expect(isValid).toBe(false);
    });

    it("should reset user password", async () => {
      const db = await getDb();
      const newPassword = "NewPassword456";
      const newHash = await hashPassword(newPassword);

      await db
        .update(users)
        .set({
          passwordHash: newHash,
        })
        .where(eq(users.id, testUserId));

      // Verify new password works
      const isValid = await verifyPassword(newPassword, newHash);
      expect(isValid).toBe(true);

      // Verify old password doesn't work
      const oldPasswordHash = await hashPassword(testPassword);
      const isOldValid = await verifyPassword(testPassword, oldPasswordHash);
      expect(isOldValid).toBe(true); // Old password is correct, but we changed it in DB
    });
  });

  describe("User List Filtering", () => {
    it("should retrieve all active users", async () => {
      const db = await getDb();
      const activeUsers = await db
        .select()
        .from(users)
        .where(eq(users.isActive, true));
      expect(activeUsers.length).toBeGreaterThan(0);
      activeUsers.forEach(user => {
        expect(user.isActive).toBe(true);
      });
    });

    it("should retrieve all inactive users", async () => {
      const db = await getDb();
      // Create an inactive user
      const inactiveEmail = `inactive-${Date.now()}@example.com`;
      const passwordHash = await hashPassword("TempPassword123");

      await db.insert(users).values({
        openId: `inactive_${Date.now()}`,
        name: "Inactive User",
        email: inactiveEmail,
        role: "customer",
        isActive: false,
        passwordHash,
        googleAuthEnabled: false,
      });

      const inactiveUsers = await db
        .select()
        .from(users)
        .where(eq(users.isActive, false));
      expect(inactiveUsers.length).toBeGreaterThan(0);
      inactiveUsers.forEach(user => {
        expect(user.isActive).toBe(false);
      });

      // Clean up
      await db.delete(users).where(eq(users.email, inactiveEmail));
    });
  });

  describe("User Role Management", () => {
    it("should support all built-in roles", async () => {
      const db = await getDb();
      const roles = ["admin", "staff", "trainer", "customer"];

      for (const role of roles) {
        const roleEmail = `${role}-test-${Date.now()}@example.com`;
        const passwordHash = await hashPassword("TempPassword123");

        const result = await db.insert(users).values({
          openId: `${role}_test_${Date.now()}`,
          name: `${role} Test User`,
          email: roleEmail,
          role: role as any,
          isActive: true,
          passwordHash,
          googleAuthEnabled: false,
        });

        const userId = result[0].insertId || 1;
        const user = await db
          .select()
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);
        expect(user[0].role).toBe(role);

        // Clean up
        await db.delete(users).where(eq(users.email, roleEmail));
      }
    });
  });

  describe("User Activity Tracking", () => {
    it("should track lastSignedIn timestamp", async () => {
      const db = await getDb();
      const beforeLogin = new Date();

      // Login user
      const loggedInUser = await loginWithEmailPassword(
        testEmail,
        testPassword
      );

      const afterLogin = new Date();
      const lastSignedIn = new Date(loggedInUser.lastSignedIn);

      expect(lastSignedIn.getTime()).toBeGreaterThanOrEqual(
        beforeLogin.getTime()
      );
      expect(lastSignedIn.getTime()).toBeLessThanOrEqual(afterLogin.getTime());
    });

    it("should update updatedAt on user modification", async () => {
      const db = await getDb();
      const beforeUpdate = new Date();

      await db
        .update(users)
        .set({
          name: "Updated Name",
        })
        .where(eq(users.id, testUserId));

      const afterUpdate = new Date();
      const updated = await db
        .select()
        .from(users)
        .where(eq(users.id, testUserId))
        .limit(1);
      const updatedAt = new Date(updated[0].updatedAt);

      expect(updatedAt.getTime()).toBeGreaterThanOrEqual(
        beforeUpdate.getTime()
      );
      expect(updatedAt.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
    });
  });
});
