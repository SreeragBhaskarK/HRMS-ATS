import { useAuth } from "./useAuth";

export type Permission = 
  | "view_all_leads"
  | "view_team_leads"
  | "view_own_leads"
  | "manage_team"
  | "manage_users"
  | "manage_workflow"
  | "view_analytics"
  | "bulk_assign"
  | "create_lead"
  | "edit_lead"
  | "delete_lead"
  | "view_reports"
  | "manage_integrations";

interface PermissionConfig {
  admin: Permission[];
  manager: Permission[];
  team_lead: Permission[];
  agent: Permission[];
  staff: Permission[];
  trainer: Permission[];
  customer: Permission[];
}

const PERMISSIONS: PermissionConfig = {
  admin: [
    "view_all_leads",
    "manage_team",
    "manage_users",
    "manage_workflow",
    "view_analytics",
    "bulk_assign",
    "create_lead",
    "edit_lead",
    "delete_lead",
    "view_reports",
    "manage_integrations",
  ],
  manager: [
    "view_all_leads",
    "manage_team",
    "view_analytics",
    "bulk_assign",
    "create_lead",
    "edit_lead",
    "view_reports",
  ],
  team_lead: [
    "view_team_leads",
    "create_lead",
    "edit_lead",
    "view_analytics",
  ],
  agent: [
    "view_own_leads",
    "create_lead",
    "edit_lead",
  ],
  staff: [
    "view_all_leads",
    "create_lead",
    "edit_lead",
    "view_analytics",
  ],
  trainer: [
    "view_all_leads",
    "view_reports",
  ],
  customer: [
    "view_own_leads",
  ],
};

export function usePermission() {
  const { user } = useAuth();

  const hasPermission = (permission: Permission): boolean => {
    if (!user) return false;
    const role = user.role as keyof PermissionConfig;
    const rolePermissions = PERMISSIONS[role] || [];
    return rolePermissions.includes(permission);
  };

  const hasAnyPermission = (permissions: Permission[]): boolean => {
    return permissions.some((p) => hasPermission(p));
  };

  const hasAllPermissions = (permissions: Permission[]): boolean => {
    return permissions.every((p) => hasPermission(p));
  };

  const canViewLeads = (): boolean => {
    return hasAnyPermission(["view_all_leads", "view_team_leads", "view_own_leads"]);
  };

  const canManageTeam = (): boolean => {
    return hasPermission("manage_team");
  };

  const canManageUsers = (): boolean => {
    return hasPermission("manage_users");
  };

  const canViewAnalytics = (): boolean => {
    return hasPermission("view_analytics");
  };

  const canBulkAssign = (): boolean => {
    return hasPermission("bulk_assign");
  };

  const canCreateLead = (): boolean => {
    return hasPermission("create_lead");
  };

  const canEditLead = (): boolean => {
    return hasPermission("edit_lead");
  };

  const canDeleteLead = (): boolean => {
    return hasPermission("delete_lead");
  };

  const canViewReports = (): boolean => {
    return hasPermission("view_reports");
  };

  const canManageWorkflow = (): boolean => {
    return hasPermission("manage_workflow");
  };

  const canManageIntegrations = (): boolean => {
    return hasPermission("manage_integrations");
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canViewLeads,
    canManageTeam,
    canManageUsers,
    canViewAnalytics,
    canBulkAssign,
    canCreateLead,
    canEditLead,
    canDeleteLead,
    canViewReports,
    canManageWorkflow,
    canManageIntegrations,
  };
}
