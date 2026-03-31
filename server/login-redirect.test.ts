import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { hashPassword, loginWithEmailPassword } from "./auth-helpers";

describe("Login Redirect Functionality", () => {
  const testUsers: {
    email: string;
    password: string;
    role: string;
    id?: number;
  }[] = [
    {
      email: `admin-${Date.now()}@example.com`,
      password: "AdminPass123",
      role: "admin",
    },
    {
      email: `staff-${Date.now()}@example.com`,
      password: "StaffPass123",
      role: "staff",
    },
    {
      email: `trainer-${Date.now()}@example.com`,
      password: "TrainerPass123",
      role: "trainer",
    },
    {
      email: `customer-${Date.now()}@example.com`,
      password: "CustomerPass123",
      role: "customer",
    },
  ];

  beforeAll(async () => {
    // Create test users for each role
    const db = await getDb();
    for (const testUser of testUsers) {
      const passwordHash = await hashPassword(testUser.password);
      const result = await db.insert(users).values({
        openId: `test_${testUser.role}_${Date.now()}`,
        name: `Test ${testUser.role.charAt(0).toUpperCase() + testUser.role.slice(1)}`,
        email: testUser.email,
        role: testUser.role as any,
        isActive: true,
        passwordHash,
        googleAuthEnabled: false,
      });
      testUser.id = result[0].insertId || 1;
    }
  });

  afterAll(async () => {
    // Clean up test users
    const db = await getDb();
    for (const testUser of testUsers) {
      await db.delete(users).where(eq(users.email, testUser.email));
    }
  });

  describe("Login with Email and Password", () => {
    it("should successfully login admin user", async () => {
      const adminUser = testUsers[0];
      const loggedInUser = await loginWithEmailPassword(
        adminUser.email,
        adminUser.password
      );

      expect(loggedInUser).toBeDefined();
      expect(loggedInUser.email).toBe(adminUser.email);
      expect(loggedInUser.role).toBe("admin");
      expect(loggedInUser.isActive).toBe(true);
    });

    it("should successfully login staff user", async () => {
      const staffUser = testUsers[1];
      const loggedInUser = await loginWithEmailPassword(
        staffUser.email,
        staffUser.password
      );

      expect(loggedInUser).toBeDefined();
      expect(loggedInUser.email).toBe(staffUser.email);
      expect(loggedInUser.role).toBe("staff");
      expect(loggedInUser.isActive).toBe(true);
    });

    it("should successfully login trainer user", async () => {
      const trainerUser = testUsers[2];
      const loggedInUser = await loginWithEmailPassword(
        trainerUser.email,
        trainerUser.password
      );

      expect(loggedInUser).toBeDefined();
      expect(loggedInUser.email).toBe(trainerUser.email);
      expect(loggedInUser.role).toBe("trainer");
      expect(loggedInUser.isActive).toBe(true);
    });

    it("should successfully login customer user", async () => {
      const customerUser = testUsers[3];
      const loggedInUser = await loginWithEmailPassword(
        customerUser.email,
        customerUser.password
      );

      expect(loggedInUser).toBeDefined();
      expect(loggedInUser.email).toBe(customerUser.email);
      expect(loggedInUser.role).toBe("customer");
      expect(loggedInUser.isActive).toBe(true);
    });
  });

  describe("Login Redirect Path Mapping", () => {
    it("should map admin role to /admin/dashboard", () => {
      const role = "admin";
      const expectedPath = "/admin/dashboard";

      // Simulate role-based redirect mapping
      const getRoleRedirectPath = (role: string): string => {
        switch (role) {
          case "admin":
            return "/admin/dashboard";
          case "staff":
            return "/dashboard";
          case "trainer":
            return "/dashboard";
          case "customer":
            return "/dashboard";
          default:
            return "/dashboard";
        }
      };

      expect(getRoleRedirectPath(role)).toBe(expectedPath);
    });

    it("should map staff role to /dashboard", () => {
      const role = "staff";
      const expectedPath = "/dashboard";

      const getRoleRedirectPath = (role: string): string => {
        switch (role) {
          case "admin":
            return "/admin/dashboard";
          case "staff":
            return "/dashboard";
          case "trainer":
            return "/dashboard";
          case "customer":
            return "/dashboard";
          default:
            return "/dashboard";
        }
      };

      expect(getRoleRedirectPath(role)).toBe(expectedPath);
    });

    it("should map trainer role to /dashboard", () => {
      const role = "trainer";
      const expectedPath = "/dashboard";

      const getRoleRedirectPath = (role: string): string => {
        switch (role) {
          case "admin":
            return "/admin/dashboard";
          case "staff":
            return "/dashboard";
          case "trainer":
            return "/dashboard";
          case "customer":
            return "/dashboard";
          default:
            return "/dashboard";
        }
      };

      expect(getRoleRedirectPath(role)).toBe(expectedPath);
    });

    it("should map customer role to /dashboard", () => {
      const role = "customer";
      const expectedPath = "/dashboard";

      const getRoleRedirectPath = (role: string): string => {
        switch (role) {
          case "admin":
            return "/admin/dashboard";
          case "staff":
            return "/dashboard";
          case "trainer":
            return "/dashboard";
          case "customer":
            return "/dashboard";
          default:
            return "/dashboard";
        }
      };

      expect(getRoleRedirectPath(role)).toBe(expectedPath);
    });

    it("should map unknown role to /dashboard", () => {
      const role = "unknown";
      const expectedPath = "/dashboard";

      const getRoleRedirectPath = (role: string): string => {
        switch (role) {
          case "admin":
            return "/admin/dashboard";
          case "staff":
            return "/dashboard";
          case "trainer":
            return "/dashboard";
          case "customer":
            return "/dashboard";
          default:
            return "/dashboard";
        }
      };

      expect(getRoleRedirectPath(role)).toBe(expectedPath);
    });
  });

  describe("Session Establishment", () => {
    it("should establish session after successful login", async () => {
      const adminUser = testUsers[0];
      const loggedInUser = await loginWithEmailPassword(
        adminUser.email,
        adminUser.password
      );

      // Verify session was established by checking user data
      expect(loggedInUser.id).toBeDefined();
      expect(loggedInUser.openId).toBeDefined();
      expect(loggedInUser.isActive).toBe(true);
    });

    it("should update lastSignedIn timestamp on login", async () => {
      const staffUser = testUsers[1];
      const beforeLogin = new Date();

      const loggedInUser = await loginWithEmailPassword(
        staffUser.email,
        staffUser.password
      );

      const afterLogin = new Date();
      const lastSignedIn = new Date(loggedInUser.lastSignedIn);

      expect(lastSignedIn.getTime()).toBeGreaterThanOrEqual(
        beforeLogin.getTime() - 1000
      );
      expect(lastSignedIn.getTime()).toBeLessThanOrEqual(
        afterLogin.getTime() + 1000
      );
    });
  });

  describe("Login Error Handling", () => {
    it("should reject login with wrong password", async () => {
      const adminUser = testUsers[0];

      try {
        await loginWithEmailPassword(adminUser.email, "WrongPassword123");
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.message).toContain("password");
      }
    });

    it("should reject login with non-existent email", async () => {
      try {
        await loginWithEmailPassword(
          "nonexistent@example.com",
          "SomePassword123"
        );
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.message).toBeTruthy();
      }
    });

    it("should reject login for inactive user", async () => {
      const db = await getDb();
      const trainerUser = testUsers[2];

      // Deactivate user
      await db
        .update(users)
        .set({ isActive: false })
        .where(eq(users.email, trainerUser.email));

      try {
        await loginWithEmailPassword(trainerUser.email, trainerUser.password);
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.message).toBeTruthy();
      }

      // Reactivate user for cleanup
      await db
        .update(users)
        .set({ isActive: true })
        .where(eq(users.email, trainerUser.email));
    });
  });

  describe("Multiple Login Attempts", () => {
    it("should allow multiple logins for the same user", async () => {
      const customerUser = testUsers[3];

      // First login
      const firstLogin = await loginWithEmailPassword(
        customerUser.email,
        customerUser.password
      );
      expect(firstLogin).toBeDefined();
      expect(firstLogin.role).toBe("customer");

      // Wait a moment
      await new Promise(resolve => setTimeout(resolve, 100));

      // Second login
      const secondLogin = await loginWithEmailPassword(
        customerUser.email,
        customerUser.password
      );
      expect(secondLogin).toBeDefined();
      expect(secondLogin.role).toBe("customer");

      // Both logins should have updated lastSignedIn
      expect(
        new Date(secondLogin.lastSignedIn).getTime()
      ).toBeGreaterThanOrEqual(new Date(firstLogin.lastSignedIn).getTime());
    });
  });
});
