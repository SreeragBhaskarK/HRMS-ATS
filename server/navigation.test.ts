import { describe, it, expect, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock context factories ───────────────────────────────────────────────────

function makeAdminCtx(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "admin-user",
      email: "admin@example.com",
      name: "Admin User",
      loginMethod: "manus",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeStaffCtx(): TrpcContext {
  return {
    user: {
      id: 2,
      openId: "staff-user",
      email: "staff@example.com",
      name: "Staff User",
      loginMethod: "manus",
      role: "staff",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeTrainerCtx(): TrpcContext {
  return {
    user: {
      id: 3,
      openId: "trainer-user",
      email: "trainer@example.com",
      name: "Trainer User",
      loginMethod: "manus",
      role: "trainer",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeCustomerCtx(): TrpcContext {
  return {
    user: {
      id: 4,
      openId: "customer-user",
      email: "customer@example.com",
      name: "Customer User",
      loginMethod: "manus",
      role: "customer",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// ─── Navigation Tests ───────────────────────────────────────────────────────

describe("Navigation Bar Functionality", () => {
  describe("Auth System - Navigation Entry Point", () => {
    it("should verify admin user can access auth.me", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.auth.me();
      expect(result).toBeDefined();
      expect(result?.user?.role).toBe("admin");
      expect(result?.user?.email).toBe("admin@example.com");
    });

    it("should verify staff user can access auth.me", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      const result = await caller.auth.me();
      expect(result).toBeDefined();
      expect(result?.user?.role).toBe("staff");
    });

    it("should verify trainer user can access auth.me", async () => {
      const caller = appRouter.createCaller(makeTrainerCtx());
      const result = await caller.auth.me();
      expect(result).toBeDefined();
      expect(result?.user?.role).toBe("trainer");
    });

    it("should verify customer user can access auth.me", async () => {
      const caller = appRouter.createCaller(makeCustomerCtx());
      const result = await caller.auth.me();
      expect(result).toBeDefined();
      expect(result?.user?.role).toBe("customer");
    });
  });

  describe("Admin Navigation - Dashboard Access", () => {
    it("should allow admin to access dashboard stats", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.dashboard.getStats();
      expect(result).toBeDefined();
      expect(result).toHaveProperty("totalLeads");
      expect(result).toHaveProperty("totalCustomers");
      expect(result).toHaveProperty("totalRevenue");
    });

    it("should allow admin to list leads", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.leads.list({ skip: 0, take: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result.leads)).toBe(true);
    });

    it("should allow admin to list users", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.users.list({ role: undefined });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should allow admin to list lead stages", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.leadStages.list();
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should allow admin to access notifications", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.notifications.list({ limit: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result.notifications)).toBe(true);
    });
  });

  describe("Staff Navigation - Restricted Access", () => {
    it("should allow staff to access dashboard stats", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      const result = await caller.dashboard.getStats();
      expect(result).toBeDefined();
    });

    it("should allow staff to list leads", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      const result = await caller.leads.list({ skip: 0, take: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result.leads)).toBe(true);
    });

    it("should deny staff access to user management", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      try {
        await caller.users.list({ role: undefined });
        expect.fail("Staff should not access user list");
      } catch (error: any) {
        expect(error.code).toBe("FORBIDDEN");
      }
    });

    it("should deny staff access to lead stages management", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      try {
        await caller.leadStages.create({
          name: "Test Stage",
          color: "#000000",
        });
        expect.fail("Staff should not create lead stages");
      } catch (error: any) {
        expect(error.code).toBe("FORBIDDEN");
      }
    });
  });

  describe("Trainer Navigation - Limited Access", () => {
    it("should allow trainer to access dashboard stats", async () => {
      const caller = appRouter.createCaller(makeTrainerCtx());
      const result = await caller.dashboard.getStats();
      expect(result).toBeDefined();
    });

    it("should deny trainer access to user management", async () => {
      const caller = appRouter.createCaller(makeTrainerCtx());
      try {
        await caller.users.list({ role: undefined });
        expect.fail("Trainer should not access user list");
      } catch (error: any) {
        expect(error.code).toBe("FORBIDDEN");
      }
    });

    it("should deny trainer access to lead creation", async () => {
      const caller = appRouter.createCaller(makeTrainerCtx());
      try {
        await caller.leads.create({
          name: "Test Lead",
          email: "test@example.com",
          phone: "",
          company: "",
          source: "",
          priority: "medium",
          status: "open",
          website: "",
          address: "",
          city: "",
          value: "",
          stageId: "",
          assignedToId: "",
        });
        expect.fail("Trainer should not create leads");
      } catch (error: any) {
        expect(error.code).toBe("FORBIDDEN");
      }
    });
  });

  describe("Customer Navigation - Portal Access", () => {
    it("should allow customer to access auth.me", async () => {
      const caller = appRouter.createCaller(makeCustomerCtx());
      const result = await caller.auth.me();
      expect(result).toBeDefined();
      expect(result?.user?.role).toBe("customer");
    });

    it("should deny customer access to leads", async () => {
      const caller = appRouter.createCaller(makeCustomerCtx());
      try {
        await caller.leads.list({ skip: 0, take: 10 });
        expect.fail("Customer should not access leads");
      } catch (error: any) {
        expect(error.code).toBe("FORBIDDEN");
      }
    });

    it("should deny customer access to users", async () => {
      const caller = appRouter.createCaller(makeCustomerCtx());
      try {
        await caller.users.list({ role: undefined });
        expect.fail("Customer should not access users");
      } catch (error: any) {
        expect(error.code).toBe("FORBIDDEN");
      }
    });
  });

  describe("Navigation State Persistence", () => {
    it("should maintain user context across multiple calls", async () => {
      const ctx = makeAdminCtx();
      const caller = appRouter.createCaller(ctx);

      const result1 = await caller.auth.me();
      const result2 = await caller.auth.me();

      expect(result1?.user?.id).toBe(result2?.user?.id);
      expect(result1?.user?.email).toBe(result2?.user?.email);
    });

    it("should maintain role context across different procedures", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());

      const authResult = await caller.auth.me();
      const statsResult = await caller.dashboard.getStats();

      expect(authResult?.user?.role).toBe("admin");
      expect(statsResult).toBeDefined();
    });
  });

  describe("Navigation Error Handling", () => {
    it("should handle unauthorized access gracefully", async () => {
      const caller = appRouter.createCaller(makeCustomerCtx());
      try {
        await caller.leads.list({ skip: 0, take: 10 });
        expect.fail("Should throw FORBIDDEN error");
      } catch (error: any) {
        expect(error.code).toBe("FORBIDDEN");
        expect(error.message).toBeDefined();
      }
    });

    it("should handle invalid parameters", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      try {
        await caller.leads.list({ skip: -1, take: 10 });
        expect.fail("Should throw validation error");
      } catch (error: any) {
        expect(error.code).toBeDefined();
      }
    });
  });

  describe("Navigation - Leads Management", () => {
    it("should allow admin to list leads with pagination", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.leads.list({ skip: 0, take: 10 });
      expect(result).toHaveProperty("leads");
      expect(result).toHaveProperty("total");
      expect(Array.isArray(result.leads)).toBe(true);
    });

    it("should allow staff to list leads with pagination", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      const result = await caller.leads.list({ skip: 0, take: 10 });
      expect(result).toHaveProperty("leads");
      expect(result).toHaveProperty("total");
    });
  });

  describe("Navigation - Notifications", () => {
    it("should allow admin to list notifications", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.notifications.list({ limit: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should allow staff to list notifications", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      const result = await caller.notifications.list({ limit: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("Navigation - Customers", () => {
    it("should allow admin to list customers", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.customers.list({ skip: 0, take: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should allow staff to list customers", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      const result = await caller.customers.list({ skip: 0, take: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("Navigation - Meetings", () => {
    it("should allow admin to list meetings", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.meetings.list({ skip: 0, take: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should allow staff to list meetings", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      const result = await caller.meetings.list({ skip: 0, take: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("Navigation - Invoices", () => {
    it("should allow admin to list invoices", async () => {
      const caller = appRouter.createCaller(makeAdminCtx());
      const result = await caller.invoices.list({ skip: 0, take: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should allow staff to list invoices", async () => {
      const caller = appRouter.createCaller(makeStaffCtx());
      const result = await caller.invoices.list({ skip: 0, take: 10 });
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
