import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId = 1): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-user-${userId}`,
    email: `test${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("Note Edit/Delete Functionality", () => {
  it("should support note update via tRPC", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    // Note: This test verifies the tRPC procedure exists and accepts correct parameters
    // Actual database operations are mocked by the tRPC context
    const result = await caller.leadNotes.update({
      id: 1,
      content: "Updated content",
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(true);
  });

  it("should support note deletion via tRPC", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    // Note: This test verifies the tRPC procedure exists and accepts correct parameters
    const result = await caller.leadNotes.delete({
      id: 1,
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(true);
  });

  it("should support note creation with content", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    const result = await caller.leadNotes.create({
      leadId: 1,
      content: "Test note content",
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(true);
  });

  it("should list notes for a lead", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    const result = await caller.leadNotes.list({
      leadId: 1,
    });

    expect(Array.isArray(result)).toBe(true);
  });

  it("should mark note as seen", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    const result = await caller.leadNotes.markSeen({
      noteId: 1,
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(true);
  });

  it("should get note read status", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    const result = await caller.leadNotes.getReadStatus({
      noteId: 1,
    });

    expect(result).toBeDefined();
  });
});
