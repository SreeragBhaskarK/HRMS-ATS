import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2, Shield, Save } from "lucide-react";
import { toast } from "sonner";

const MODULES = [
  { key: "leads", label: "Leads" },
  { key: "customers", label: "Customers" },
  { key: "meetings", label: "Meetings" },
  { key: "tasks", label: "Tasks" },
  { key: "invoices", label: "Invoices" },
  { key: "payments", label: "Payments" },
  { key: "reports", label: "Reports" },
  { key: "training_sessions", label: "Training Sessions" },
  { key: "call_logs", label: "Call Logs" },
  { key: "calendar", label: "Calendar" },
];

const ROLES = ["staff", "trainer", "customer"] as const;
type Role = (typeof ROLES)[number];

type PermKey = "canView" | "canCreate" | "canEdit" | "canDelete";

export default function AdminPermissions() {
  const {
    data: permissions,
    isLoading,
    refetch,
  } = trpc.permissions.list.useQuery({});
  const upsertMutation = trpc.permissions.upsert.useMutation({
    onSuccess: () => {
      toast.success("Permission saved");
      refetch();
    },
  });

  const [activeRole, setActiveRole] = useState<Role>("staff");

  const getPermission = (role: string, module: string) => {
    return (permissions as any[])?.find(
      p => p.role === role && p.module === module
    );
  };

  const togglePerm = (
    role: Role,
    module: string,
    key: PermKey,
    current: boolean
  ) => {
    const perm = getPermission(role, module);
    upsertMutation.mutate({
      role,
      module,
      canView: key === "canView" ? !current : (perm?.canView ?? false),
      canCreate: key === "canCreate" ? !current : (perm?.canCreate ?? false),
      canEdit: key === "canEdit" ? !current : (perm?.canEdit ?? false),
      canDelete: key === "canDelete" ? !current : (perm?.canDelete ?? false),
    });
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Role Permissions
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Control what each role can view, create, edit, and delete
          </p>
        </div>

        {/* Role Tabs */}
        <div className="flex gap-2">
          {ROLES.map(role => (
            <Button
              key={role}
              variant={activeRole === role ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveRole(role)}
              className="capitalize"
            >
              {role}
            </Button>
          ))}
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Shield size={16} />
              {activeRole.charAt(0).toUpperCase() + activeRole.slice(1)}{" "}
              Permissions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Module
                      </th>
                      <th className="text-center px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        View
                      </th>
                      <th className="text-center px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Create
                      </th>
                      <th className="text-center px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Edit
                      </th>
                      <th className="text-center px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Delete
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {MODULES.map(mod => {
                      const perm = getPermission(activeRole, mod.key);
                      return (
                        <tr
                          key={mod.key}
                          className="hover:bg-muted/20 transition-colors"
                        >
                          <td className="px-4 py-3 font-medium text-foreground">
                            {mod.label}
                          </td>
                          {(
                            [
                              "canView",
                              "canCreate",
                              "canEdit",
                              "canDelete",
                            ] as PermKey[]
                          ).map(key => (
                            <td key={key} className="px-4 py-3 text-center">
                              <Switch
                                checked={perm?.[key] ?? false}
                                onCheckedChange={() =>
                                  togglePerm(
                                    activeRole,
                                    mod.key,
                                    key,
                                    perm?.[key] ?? false
                                  )
                                }
                                disabled={upsertMutation.isPending}
                              />
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
          <strong>Note:</strong> Permission changes take effect immediately.
          Users will see updated access on their next navigation.
        </div>
      </div>
    </CRMLayout>
  );
}
