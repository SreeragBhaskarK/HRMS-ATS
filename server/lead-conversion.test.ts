import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createLead, getLeadById, updateLead } from "./db";
import { createCustomer, getCustomers } from "./db";

describe("Lead to Customer Conversion", () => {
  let testLeadId: number;
  let testCustomerId: number;

  beforeAll(async () => {
    // Create a test lead
    const leadResult = await createLead({
      name: "John Doe",
      email: "john@example.com",
      phone: "+1234567890",
      company: "Test Company",
      source: "Website",
      value: "5000",
      priority: "high",
    });
    testLeadId = Array.isArray(leadResult)
      ? (leadResult[0] as any).insertId
      : 0;
  });

  afterAll(async () => {
    // Cleanup would happen here if needed
  });

  it("should retrieve lead data for conversion", async () => {
    const leadData = await getLeadById(testLeadId);
    expect(leadData).toBeDefined();
    expect(leadData?.lead).toBeDefined();
    expect(leadData?.lead.name).toBe("John Doe");
    expect(leadData?.lead.email).toBe("john@example.com");
    expect(leadData?.lead.company).toBe("Test Company");
  });

  it("should have all required fields for customer conversion", async () => {
    const leadData = await getLeadById(testLeadId);
    const lead = leadData?.lead;

    expect(lead?.name).toBeTruthy();
    expect(lead?.email).toBeTruthy();
    expect(lead?.phone).toBeTruthy();
    expect(lead?.company).toBeTruthy();
  });

  it("should update lead status to won after conversion", async () => {
    await updateLead(testLeadId, { status: "won" });
    const updatedLead = await getLeadById(testLeadId);
    expect(updatedLead?.lead.status).toBe("won");
  });

  it("should create customer from lead data", async () => {
    const leadData = await getLeadById(testLeadId);
    const lead = leadData?.lead;

    const customerResult = await createCustomer({
      name: lead!.name,
      email: lead!.email || undefined,
      phone: lead!.phone || undefined,
      company: lead!.company || undefined,
      notes: lead!.notes || undefined,
      isActive: true,
    });

    testCustomerId = Array.isArray(customerResult)
      ? (customerResult[0] as any).insertId
      : 0;

    expect(testCustomerId).toBeGreaterThan(0);
  });

  it("should verify customer was created with correct data", async () => {
    const customers = await getCustomers({});
    const newCustomer = customers.find(c => c.id === testCustomerId);

    expect(newCustomer).toBeDefined();
    expect(newCustomer?.name).toBe("John Doe");
    expect(newCustomer?.email).toBe("john@example.com");
    expect(newCustomer?.company).toBe("Test Company");
    expect(newCustomer?.isActive).toBe(true);
  });

  it("should preserve lead information in customer record", async () => {
    const customers = await getCustomers({});
    const customer = customers.find(c => c.id === testCustomerId);

    expect(customer?.phone).toBe("+1234567890");
    expect(customer?.email).toBe("john@example.com");
  });

  it("should handle conversion with minimal lead data", async () => {
    // Create a minimal lead
    const minimalLeadResult = await createLead({
      name: "Jane Smith",
      priority: "medium",
    });
    const minimalLeadId = Array.isArray(minimalLeadResult)
      ? (minimalLeadResult[0] as any).insertId
      : 0;

    const leadData = await getLeadById(minimalLeadId);
    const lead = leadData?.lead;

    // Should still be able to create customer
    const customerResult = await createCustomer({
      name: lead!.name,
      email: lead!.email || undefined,
      phone: lead!.phone || undefined,
      company: lead!.company || undefined,
      isActive: true,
    });

    const customerId = Array.isArray(customerResult)
      ? (customerResult[0] as any).insertId
      : 0;

    expect(customerId).toBeGreaterThan(0);

    const customers = await getCustomers({});
    const newCustomer = customers.find(c => c.id === customerId);
    expect(newCustomer?.name).toBe("Jane Smith");
  });

  it("should mark lead as won during conversion", async () => {
    const leadData = await getLeadById(testLeadId);
    expect(leadData?.lead.status).toBe("won");
  });
});
