import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  hashPassword,
  verifyPassword,
  loginWithEmailPassword,
  createUserWithPassword,
  requestPasswordReset,
  resetPasswordWithToken,
  changePassword,
  enableGoogleAuthForUser,
  disableGoogleAuthForUser,
  adminResetUserPassword,
} from "./auth-helpers";
import { getDb } from "./db";
import { users, passwordResetTokens } from "../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Authentication System", () => {
  let testUserId: number;
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = "TestPassword123";
  const newPassword = "NewPassword456";

  beforeAll(async () => {
    // Clean up any existing test user
    const db = await getDb();
    await db.delete(users).where(eq(users.email, testEmail));
  });

  afterAll(async () => {
    // Clean up test data
    const db = await getDb();
    await db.delete(users).where(eq(users.email, testEmail));
    await db
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.userId, testUserId));
  });

  describe("Password Hashing", () => {
    it("should hash a password", async () => {
      const hash = await hashPassword(testPassword);
      expect(hash).toBeDefined();
      expect(hash).not.toBe(testPassword);
      expect(hash.length).toBeGreaterThan(0);
    });

    it("should verify a correct password", async () => {
      const hash = await hashPassword(testPassword);
      const isValid = await verifyPassword(testPassword, hash);
      expect(isValid).toBe(true);
    });

    it("should reject an incorrect password", async () => {
      const hash = await hashPassword(testPassword);
      const isValid = await verifyPassword("WrongPassword", hash);
      expect(isValid).toBe(false);
    });

    it("should generate different hashes for the same password", async () => {
      const hash1 = await hashPassword(testPassword);
      const hash2 = await hashPassword(testPassword);
      expect(hash1).not.toBe(hash2);
      // But both should verify correctly
      expect(await verifyPassword(testPassword, hash1)).toBe(true);
      expect(await verifyPassword(testPassword, hash2)).toBe(true);
    });
  });

  describe("User Creation", () => {
    it("should create a user with email and password", async () => {
      const result = await createUserWithPassword({
        name: "Test User",
        email: testEmail,
        phone: "1234567890",
        role: "staff",
        password: testPassword,
      });

      expect(result).toBeDefined();

      // Fetch the created user to verify
      const db = await getDb();
      const createdUser = await db
        .select()
        .from(users)
        .where(eq(users.email, testEmail))
        .limit(1);
      expect(createdUser).toHaveLength(1);
      expect(createdUser[0].name).toBe("Test User");
      expect(createdUser[0].email).toBe(testEmail);
      expect(createdUser[0].role).toBe("staff");
      expect(createdUser[0].passwordHash).toBeDefined();
      expect(createdUser[0].isActive).toBe(true);
      expect(createdUser[0].googleAuthEnabled).toBe(false);

      testUserId = createdUser[0].id;
    });

    it("should reject duplicate email", async () => {
      await expect(
        createUserWithPassword({
          name: "Another User",
          email: testEmail,
          role: "staff",
          password: testPassword,
        })
      ).rejects.toThrow("User with this email already exists");
    });
  });

  describe("Email/Password Login", () => {
    it("should login with correct email and password", async () => {
      const user = await loginWithEmailPassword(testEmail, testPassword);
      expect(user).toBeDefined();
      expect(user.email).toBe(testEmail);
      expect(user.id).toBe(testUserId);
      expect(user.name).toBe("Test User");
    });

    it("should reject login with incorrect password", async () => {
      await expect(
        loginWithEmailPassword(testEmail, "WrongPassword")
      ).rejects.toThrow("Invalid password");
    });

    it("should reject login with non-existent email", async () => {
      await expect(
        loginWithEmailPassword("nonexistent@example.com", testPassword)
      ).rejects.toThrow("User not found");
    });

    it("should reject login for inactive user", async () => {
      // Deactivate the user
      const db = await getDb();
      await db
        .update(users)
        .set({ isActive: false })
        .where(eq(users.id, testUserId));

      await expect(
        loginWithEmailPassword(testEmail, testPassword)
      ).rejects.toThrow("User account is inactive");

      // Reactivate for other tests
      await db
        .update(users)
        .set({ isActive: true })
        .where(eq(users.id, testUserId));
    });
  });

  describe("Password Reset", () => {
    it("should request a password reset token", async () => {
      const result = await requestPasswordReset(testEmail);
      expect(result).toBeDefined();
      expect(result?.token).toBeDefined();
      expect(result?.token.length).toBeGreaterThan(0);
      expect(result?.expiresAt).toBeDefined();
      expect(result?.userId).toBe(testUserId);
    });

    it("should not reveal if email exists", async () => {
      const result = await requestPasswordReset("nonexistent@example.com");
      expect(result).toBeNull();
    });

    it("should reset password with valid token", async () => {
      const resetRequest = await requestPasswordReset(testEmail);
      expect(resetRequest).toBeDefined();

      const token = resetRequest!.token;
      await resetPasswordWithToken(token, newPassword);

      // Verify new password works
      const user = await loginWithEmailPassword(testEmail, newPassword);
      expect(user).toBeDefined();
      expect(user.email).toBe(testEmail);

      // Verify old password doesn't work
      await expect(
        loginWithEmailPassword(testEmail, testPassword)
      ).rejects.toThrow("Invalid password");
    });

    it("should reject invalid reset token", async () => {
      await expect(
        resetPasswordWithToken("invalid-token", newPassword)
      ).rejects.toThrow("Invalid reset token");
    });

    it("should reject expired reset token", async () => {
      const db = await getDb();

      // Create an expired token
      const expiredToken = "expired-token-" + Date.now();
      const expiredDate = new Date(Date.now() - 1000); // 1 second in the past

      await db.insert(passwordResetTokens).values({
        userId: testUserId,
        token: expiredToken,
        expiresAt: expiredDate,
      });

      await expect(
        resetPasswordWithToken(expiredToken, newPassword)
      ).rejects.toThrow("Reset token has expired");

      // Verify the expired token was deleted
      const tokens = await db
        .select()
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.token, expiredToken));
      expect(tokens).toHaveLength(0);
    });
  });

  describe("Change Password", () => {
    it("should change password for logged-in user", async () => {
      const anotherPassword = "AnotherPassword789";

      await changePassword(testUserId, newPassword, anotherPassword);

      // Verify new password works
      const user = await loginWithEmailPassword(testEmail, anotherPassword);
      expect(user).toBeDefined();

      // Verify old password doesn't work
      await expect(
        loginWithEmailPassword(testEmail, newPassword)
      ).rejects.toThrow("Invalid password");

      // Reset for other tests
      await changePassword(testUserId, anotherPassword, testPassword);
    });

    it("should reject change with incorrect current password", async () => {
      await expect(
        changePassword(testUserId, "WrongCurrentPassword", newPassword)
      ).rejects.toThrow("Current password is incorrect");
    });

    it("should reject change for non-existent user", async () => {
      await expect(
        changePassword(99999, testPassword, newPassword)
      ).rejects.toThrow("User not found");
    });
  });

  describe("Admin Password Reset", () => {
    it("should reset user password as admin", async () => {
      const adminNewPassword = "AdminResetPassword123";

      await adminResetUserPassword(testUserId, adminNewPassword);

      // Verify new password works
      const user = await loginWithEmailPassword(testEmail, adminNewPassword);
      expect(user).toBeDefined();

      // Reset for other tests
      await adminResetUserPassword(testUserId, testPassword);
    });
  });

  describe("Google Auth Control", () => {
    it("should enable Google auth for a user", async () => {
      await enableGoogleAuthForUser(testUserId);

      const db = await getDb();
      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, testUserId))
        .limit(1);
      expect(user[0].googleAuthEnabled).toBe(true);
    });

    it("should disable Google auth for a user", async () => {
      await disableGoogleAuthForUser(testUserId);

      const db = await getDb();
      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, testUserId))
        .limit(1);
      expect(user[0].googleAuthEnabled).toBe(false);
    });
  });
});
