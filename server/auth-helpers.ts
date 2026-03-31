import { users, passwordResetTokens } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { getDb } from "./db";

const SALT_ROUNDS = 10;
const PASSWORD_RESET_EXPIRY_HOURS = 24;

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Login with email and password
 */
export async function loginWithEmailPassword(email: string, password: string) {
  const db = await getDb();
  const user = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user || user.length === 0) {
    throw new Error("User not found");
  }

  const foundUser = user[0];

  // Check if user is active
  if (!foundUser.isActive) {
    throw new Error("User account is inactive");
  }

  // Check if user has password set
  if (!foundUser.passwordHash) {
    throw new Error("User has not set up email/password login");
  }

  // Verify password
  const isPasswordValid = await verifyPassword(
    password,
    foundUser.passwordHash
  );
  if (!isPasswordValid) {
    throw new Error("Invalid password");
  }

  // Update last signed in
  const db2 = await getDb();
  await db2
    .update(users)
    .set({ lastSignedIn: new Date() })
    .where(eq(users.id, foundUser.id));

  return foundUser;
}

/**
 * Create a new user with email and password (admin only)
 */
export async function createUserWithPassword(data: {
  name: string;
  email: string;
  phone?: string;
  role: "admin" | "staff" | "trainer" | "customer";
  password: string;
}) {
  // Check if user already exists
  const db = await getDb();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, data.email))
    .limit(1);
  if (existing && existing.length > 0) {
    throw new Error("User with this email already exists");
  }

  const passwordHash = await hashPassword(data.password);
  const openId = `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const db2 = await getDb();
  const result = await db2.insert(users).values({
    openId,
    name: data.name,
    email: data.email,
    phone: data.phone,
    role: data.role,
    passwordHash,
    loginMethod: "email_password",
    isActive: true,
    googleAuthEnabled: false,
  });

  return result;
}

/**
 * Request a password reset token
 */
export async function requestPasswordReset(email: string) {
  const db = await getDb();
  const user = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user || user.length === 0) {
    // Don't reveal if email exists (security best practice)
    return null;
  }

  const foundUser = user[0];

  // Generate reset token
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(
    Date.now() + PASSWORD_RESET_EXPIRY_HOURS * 60 * 60 * 1000
  );

  // Delete any existing tokens for this user
  const db2 = await getDb();
  await db2
    .delete(passwordResetTokens)
    .where(eq(passwordResetTokens.userId, foundUser.id));

  // Create new token
  await db2.insert(passwordResetTokens).values({
    userId: foundUser.id,
    token,
    expiresAt,
  });

  return { userId: foundUser.id, token, expiresAt };
}

/**
 * Verify and use password reset token
 */
export async function resetPasswordWithToken(
  token: string,
  newPassword: string
) {
  const db = await getDb();
  const resetToken = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.token, token))
    .limit(1);

  if (!resetToken || resetToken.length === 0) {
    throw new Error("Invalid reset token");
  }

  const foundToken = resetToken[0];

  // Check if token is expired
  if (new Date() > foundToken.expiresAt) {
    const db2 = await getDb();
    await db2
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.id, foundToken.id));
    throw new Error("Reset token has expired");
  }

  // Hash new password
  const passwordHash = await hashPassword(newPassword);

  // Update user password
  const db2 = await getDb();
  await db2
    .update(users)
    .set({ passwordHash })
    .where(eq(users.id, foundToken.userId));

  // Delete the used token
  await db2
    .delete(passwordResetTokens)
    .where(eq(passwordResetTokens.id, foundToken.id));

  return { success: true };
}

/**
 * Change password for logged-in user
 */
export async function changePassword(
  userId: number,
  oldPassword: string,
  newPassword: string
) {
  const db = await getDb();
  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || user.length === 0) {
    throw new Error("User not found");
  }

  const foundUser = user[0];

  // Verify old password
  if (!foundUser.passwordHash) {
    throw new Error("User does not have a password set");
  }

  const isPasswordValid = await verifyPassword(
    oldPassword,
    foundUser.passwordHash
  );
  if (!isPasswordValid) {
    throw new Error("Current password is incorrect");
  }

  // Hash new password
  const passwordHash = await hashPassword(newPassword);

  // Update password
  const db2 = await getDb();
  await db2.update(users).set({ passwordHash }).where(eq(users.id, userId));

  return { success: true };
}

/**
 * Enable Google login for a user (admin only)
 */
export async function enableGoogleAuthForUser(userId: number) {
  const db = await getDb();
  await db
    .update(users)
    .set({ googleAuthEnabled: true })
    .where(eq(users.id, userId));
  return { success: true };
}

/**
 * Disable Google login for a user (admin only)
 */
export async function disableGoogleAuthForUser(userId: number) {
  const db = await getDb();
  await db
    .update(users)
    .set({ googleAuthEnabled: false })
    .where(eq(users.id, userId));
  return { success: true };
}

/**
 * Get user by email (for login)
 */
export async function getUserByEmail(email: string) {
  const db = await getDb();
  const user = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return user && user.length > 0 ? user[0] : null;
}

/**
 * Update user password (admin can reset user password)
 */
export async function adminResetUserPassword(
  userId: number,
  newPassword: string
) {
  const passwordHash = await hashPassword(newPassword);
  const db = await getDb();
  await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
  return { success: true };
}
