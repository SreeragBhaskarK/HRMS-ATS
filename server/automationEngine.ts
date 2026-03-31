import { db } from "./db";
import { leads, users, automationRules } from "@/drizzle/schema";
import { eq, and, lt, gte } from "drizzle-orm";

export interface AutomationRule {
  id: number;
  name: string;
  description?: string;
  enabled: boolean;
  triggerType: "lead_created" | "lead_status_changed" | "time_based" | "manual";
  triggerConditions: Record<string, any>;
  action: "auto_assign" | "escalate" | "notify" | "update_status";
  actionConfig: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export class AutomationEngine {
  /**
   * Execute automation rules for lead creation
   */
  static async executeLeadCreatedRules(leadId: number) {
    const rules = await db
      .select()
      .from(automationRules)
      .where(
        and(
          eq(automationRules.triggerType, "lead_created"),
          eq(automationRules.enabled, true)
        )
      );

    for (const rule of rules) {
      await this.executeRule(rule, { leadId });
    }
  }

  /**
   * Execute automation rules for lead status changes
   */
  static async executeLeadStatusChangedRules(
    leadId: number,
    newStatus: string
  ) {
    const rules = await db
      .select()
      .from(automationRules)
      .where(
        and(
          eq(automationRules.triggerType, "lead_status_changed"),
          eq(automationRules.enabled, true)
        )
      );

    for (const rule of rules) {
      const conditions = rule.triggerConditions as any;
      if (conditions.targetStatus === newStatus || !conditions.targetStatus) {
        await this.executeRule(rule, { leadId, newStatus });
      }
    }
  }

  /**
   * Execute time-based automation rules (e.g., escalate after 5 days)
   */
  static async executeTimeBasedRules() {
    const rules = await db
      .select()
      .from(automationRules)
      .where(
        and(
          eq(automationRules.triggerType, "time_based"),
          eq(automationRules.enabled, true)
        )
      );

    for (const rule of rules) {
      const conditions = rule.triggerConditions as any;
      const daysThreshold = conditions.daysInactive || 5;
      const thresholdDate = new Date();
      thresholdDate.setDate(thresholdDate.getDate() - daysThreshold);

      // Find leads that haven't been updated
      const staleLead = await db
        .select()
        .from(leads)
        .where(lt(leads.updatedAt, thresholdDate))
        .limit(1);

      if (staleLead.length > 0) {
        await this.executeRule(rule, { leadId: staleLead[0].id });
      }
    }
  }

  /**
   * Execute a single automation rule
   */
  private static async executeRule(rule: any, context: Record<string, any>) {
    try {
      switch (rule.action) {
        case "auto_assign":
          await this.executeAutoAssign(rule, context);
          break;
        case "escalate":
          await this.executeEscalate(rule, context);
          break;
        case "notify":
          await this.executeNotify(rule, context);
          break;
        case "update_status":
          await this.executeUpdateStatus(rule, context);
          break;
      }

      // Log rule execution
      console.log(`[Automation] Rule "${rule.name}" executed successfully`);
    } catch (error) {
      console.error(`[Automation] Rule "${rule.name}" failed:`, error);
    }
  }

  /**
   * Auto-assign lead to team member with lowest load
   */
  private static async executeAutoAssign(rule: any, context: any) {
    const config = rule.actionConfig as any;
    const { leadId } = context;

    // Get team members with their current lead counts
    const teamMembers = await db
      .select({
        id: users.id,
        name: users.name,
        leadCount: db.sql`COUNT(${leads.id})`,
      })
      .from(users)
      .leftJoin(leads, eq(leads.assignedToId, users.id))
      .where(eq(users.role, config.targetRole || "agent"))
      .groupBy(users.id);

    if (teamMembers.length === 0) return;

    // Find team member with lowest lead count
    const assignTo = teamMembers.reduce((min, current) =>
      (current.leadCount as number) < (min.leadCount as number) ? current : min
    );

    // Assign lead
    await db
      .update(leads)
      .set({ assignedToId: assignTo.id })
      .where(eq(leads.id, leadId));
  }

  /**
   * Escalate lead to manager
   */
  private static async executeEscalate(rule: any, context: any) {
    const { leadId } = context;

    // Get the current assignee
    const lead = await db.select().from(leads).where(eq(leads.id, leadId));
    if (lead.length === 0) return;

    const assignee = await db
      .select()
      .from(users)
      .where(eq(users.id, lead[0].assignedToId));
    if (assignee.length === 0) return;

    // Find manager
    const manager = await db
      .select()
      .from(users)
      .where(eq(users.id, assignee[0].managerId));
    if (manager.length === 0) return;

    // Reassign to manager
    await db
      .update(leads)
      .set({ assignedToId: manager[0].id })
      .where(eq(leads.id, leadId));
  }

  /**
   * Send notification
   */
  private static async executeNotify(rule: any, context: any) {
    const config = rule.actionConfig as any;
    const { leadId } = context;

    // Get lead details
    const lead = await db.select().from(leads).where(eq(leads.id, leadId));
    if (lead.length === 0) return;

    // Get assignee
    const assignee = await db
      .select()
      .from(users)
      .where(eq(users.id, lead[0].assignedToId));
    if (assignee.length === 0) return;

    // Send notification (implement based on your notification system)
    console.log(
      `[Notification] ${config.message || "Automation rule triggered"}`
    );
  }

  /**
   * Update lead status
   */
  private static async executeUpdateStatus(rule: any, context: any) {
    const config = rule.actionConfig as any;
    const { leadId } = context;

    await db
      .update(leads)
      .set({ status: config.newStatus })
      .where(eq(leads.id, leadId));
  }
}

/**
 * Create a new automation rule
 */
export async function createAutomationRule(
  name: string,
  triggerType: string,
  triggerConditions: Record<string, any>,
  action: string,
  actionConfig: Record<string, any>
) {
  return await db.insert(automationRules).values({
    name,
    triggerType: triggerType as any,
    triggerConditions: JSON.stringify(triggerConditions),
    action: action as any,
    actionConfig: JSON.stringify(actionConfig),
    enabled: true,
  });
}

/**
 * Update automation rule
 */
export async function updateAutomationRule(
  id: number,
  updates: Partial<AutomationRule>
) {
  return await db
    .update(automationRules)
    .set({
      ...updates,
      triggerConditions: updates.triggerConditions
        ? JSON.stringify(updates.triggerConditions)
        : undefined,
      actionConfig: updates.actionConfig
        ? JSON.stringify(updates.actionConfig)
        : undefined,
    })
    .where(eq(automationRules.id, id));
}

/**
 * Delete automation rule
 */
export async function deleteAutomationRule(id: number) {
  return await db.delete(automationRules).where(eq(automationRules.id, id));
}

/**
 * Get all automation rules
 */
export async function getAllAutomationRules() {
  return await db.select().from(automationRules);
}
