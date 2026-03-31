import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { encryptData, decryptData } from "./encryption";
import {
  getIntegrationSettings,
  updateIntegrationSettings,
  getAllIntegrationSettings,
} from "./db";

describe("Integration Settings - Encryption", () => {
  it("should encrypt and decrypt Google Calendar settings", () => {
    const original = {
      clientId: "test-client-id-123",
      clientSecret: "test-client-secret-456",
    };

    const encrypted = encryptData(original);
    expect(encrypted).toBeTruthy();
    expect(typeof encrypted).toBe("string");
    expect(encrypted).not.toContain("test-client-id");
    expect(encrypted).not.toContain("test-client-secret");

    const decrypted = decryptData(encrypted);
    expect(decrypted).toEqual(original);
  });

  it("should encrypt and decrypt Zoom settings", () => {
    const original = {
      accountId: "zoom-account-123",
      clientId: "zoom-client-456",
      clientSecret: "zoom-secret-789",
    };

    const encrypted = encryptData(original);
    const decrypted = decryptData(encrypted);
    expect(decrypted).toEqual(original);
  });

  it("should encrypt and decrypt Stripe settings", () => {
    const original = {
      publishableKey: "pk_test_123456789",
      secretKey: "sk_test_987654321",
    };

    const encrypted = encryptData(original);
    const decrypted = decryptData(encrypted);
    expect(decrypted).toEqual(original);
  });

  it("should produce different encrypted output for same input", () => {
    const data = { key: "value" };
    const encrypted1 = encryptData(data);
    const encrypted2 = encryptData(data);

    // Due to random IV, encrypted outputs should be different
    expect(encrypted1).not.toBe(encrypted2);

    // But both should decrypt to same value
    expect(decryptData(encrypted1)).toEqual(data);
    expect(decryptData(encrypted2)).toEqual(data);
  });

  it("should handle empty strings in encrypted data", () => {
    const original = {
      clientId: "",
      clientSecret: "",
    };

    const encrypted = encryptData(original);
    const decrypted = decryptData(encrypted);
    expect(decrypted).toEqual(original);
  });

  it("should handle special characters in encrypted data", () => {
    const original = {
      clientId: "client-id-with-special-!@#$%^&*()",
      clientSecret: "secret-with-quotes-\"and-'apostrophes'",
    };

    const encrypted = encryptData(original);
    const decrypted = decryptData(encrypted);
    expect(decrypted).toEqual(original);
  });

  it("should throw error on corrupted encrypted data", () => {
    const corrupted = "invalid-base64-data!!!";
    expect(() => decryptData(corrupted)).toThrow();
  });

  it("should throw error on tampered encrypted data", () => {
    const original = { key: "value" };
    const encrypted = encryptData(original);

    // Tamper with the encrypted data
    const tampered = encrypted.slice(0, -10) + "corrupted!";
    expect(() => decryptData(tampered)).toThrow();
  });
});

describe("Integration Settings - Database", () => {
  it("should save and retrieve integration settings", async () => {
    const testData = {
      clientId: "test-client-123",
      clientSecret: "test-secret-456",
    };

    const encrypted = encryptData(testData);

    // Save settings
    await updateIntegrationSettings("google_calendar", encrypted, 1);

    // Retrieve settings
    const retrieved = await getIntegrationSettings("google_calendar");
    expect(retrieved).toBeTruthy();
    expect(retrieved?.encryptedConfig).toBe(encrypted);

    // Decrypt and verify
    const decrypted = decryptData(retrieved!.encryptedConfig);
    expect(decrypted).toEqual(testData);
  });

  it("should update existing integration settings", async () => {
    const testData1 = { clientId: "client-1", clientSecret: "secret-1" };
    const testData2 = { clientId: "client-2", clientSecret: "secret-2" };

    const encrypted1 = encryptData(testData1);
    const encrypted2 = encryptData(testData2);

    // Save first version
    await updateIntegrationSettings("zoom", encrypted1, 1);
    let retrieved = await getIntegrationSettings("zoom");
    expect(decryptData(retrieved!.encryptedConfig)).toEqual(testData1);

    // Update with second version
    await updateIntegrationSettings("zoom", encrypted2, 1);
    retrieved = await getIntegrationSettings("zoom");
    expect(decryptData(retrieved!.encryptedConfig)).toEqual(testData2);
  });

  it("should retrieve all integration settings", async () => {
    const googleData = {
      clientId: "google-123",
      clientSecret: "google-secret",
    };
    const zoomData = {
      accountId: "zoom-123",
      clientId: "zoom-client",
      clientSecret: "zoom-secret",
    };
    const stripeData = {
      publishableKey: "pk_test_123",
      secretKey: "sk_test_456",
    };

    // Save all three
    await updateIntegrationSettings(
      "google_calendar",
      encryptData(googleData),
      1
    );
    await updateIntegrationSettings("zoom", encryptData(zoomData), 1);
    await updateIntegrationSettings("stripe", encryptData(stripeData), 1);

    // Retrieve all
    const all = await getAllIntegrationSettings();
    expect(all.length).toBeGreaterThanOrEqual(3);

    // Verify each one
    const google = all.find(s => s.integrationName === "google_calendar");
    const zoom = all.find(s => s.integrationName === "zoom");
    const stripe = all.find(s => s.integrationName === "stripe");

    expect(google).toBeTruthy();
    expect(zoom).toBeTruthy();
    expect(stripe).toBeTruthy();
  });

  it("should return null for non-existent integration", async () => {
    const result = await getIntegrationSettings(
      "non_existent_integration_12345"
    );
    expect(result).toBeNull();
  });
});
