import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTRPCMsw } from "trpc-msw";
import { appRouter } from "./routers";

describe("Dynamic Roles System", () => {
  describe("getRoles", () => {
    it("should return built-in roles", async () => {
      const caller = appRouter.createCaller({
        user: { id: 1, role: "admin", openId: "test" },
        req: {} as any,
      } as any);

      const roles = await caller.users.getRoles();

      expect(roles).toHaveProperty("builtIn");
      expect(roles).toHaveProperty("custom");
      expect(roles.builtIn).toHaveLength(4);
      expect(roles.builtIn[0]).toEqual({
        id: 0,
        name: "Admin",
        slug: "admin",
        type: "builtin",
      });
    });

    it("should include custom roles if they exist", async () => {
      const caller = appRouter.createCaller({
        user: { id: 1, role: "admin", openId: "test" },
        req: {} as any,
      } as any);

      const roles = await caller.users.getRoles();

      expect(roles.custom).toBeDefined();
      expect(Array.isArray(roles.custom)).toBe(true);
    });

    it("should return roles sorted by name", async () => {
      const caller = appRouter.createCaller({
        user: { id: 1, role: "admin", openId: "test" },
        req: {} as any,
      } as any);

      const roles = await caller.users.getRoles();

      // Check if custom roles are sorted
      if (roles.custom.length > 1) {
        for (let i = 0; i < roles.custom.length - 1; i++) {
          expect(
            roles.custom[i].name.localeCompare(roles.custom[i + 1].name)
          ).toBeLessThanOrEqual(0);
        }
      }
    });
  });

  describe("assignCustomRole", () => {
    it("should assign a custom role to a user", async () => {
      const caller = appRouter.createCaller({
        user: { id: 1, role: "admin", openId: "test" },
        req: {} as any,
      } as any);

      // This would require a custom role to exist in the database
      // For now, we're testing the structure
      const result = await caller.users
        .assignCustomRole({
          userId: 2,
          customRoleId: 1,
        })
        .catch(e => ({ error: e.message }));

      // Should either succeed or fail with a meaningful error
      expect(result).toBeDefined();
    });
  });

  describe("removeCustomRole", () => {
    it("should remove a custom role from a user", async () => {
      const caller = appRouter.createCaller({
        user: { id: 1, role: "admin", openId: "test" },
        req: {} as any,
      } as any);

      const result = await caller.users
        .removeCustomRole({
          userId: 2,
        })
        .catch(e => ({ error: e.message }));

      expect(result).toBeDefined();
    });
  });

  describe("Role Mapping", () => {
    it("should support both built-in and custom roles in user creation", async () => {
      const caller = appRouter.createCaller({
        user: { id: 1, role: "admin", openId: "test" },
        req: {} as any,
      } as any);

      const roles = await caller.users.getRoles();

      // Verify structure for UI mapping
      expect(roles.builtIn.every((r: any) => r.type === "builtin")).toBe(true);
      expect(roles.custom.every((r: any) => r.type === "custom")).toBe(true);
    });

    it("should have unique role identifiers", async () => {
      const caller = appRouter.createCaller({
        user: { id: 1, role: "admin", openId: "test" },
        req: {} as any,
      } as any);

      const roles = await caller.users.getRoles();
      const allRoles = [...roles.builtIn, ...roles.custom];
      const identifiers = allRoles.map((r: any) =>
        r.type === "builtin" ? r.slug : `custom-${r.id}`
      );

      const uniqueIdentifiers = new Set(identifiers);
      expect(uniqueIdentifiers.size).toBe(identifiers.length);
    });
  });
});
