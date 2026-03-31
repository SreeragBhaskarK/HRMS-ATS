import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Download, Filter, X } from "lucide-react";
import { toast } from "sonner";

interface AuditLog {
  id: number;
  user_id: number;
  action: string;
  entity_type: string;
  entity_id?: number;
  entity_name?: string;
  changes?: any;
  created_at: string;
  user?: {
    name: string;
    email: string;
  };
}

interface AuditLogViewerProps {
  logs: AuditLog[];
  isLoading?: boolean;
  onExport?: () => void;
}

const ACTION_COLORS: Record<string, string> = {
  bulk_assign_team_members: "bg-blue-100 text-blue-800",
  assign_manager: "bg-green-100 text-green-800",
  role_change: "bg-purple-100 text-purple-800",
  manager_reassignment: "bg-orange-100 text-orange-800",
  user_created: "bg-emerald-100 text-emerald-800",
  user_updated: "bg-cyan-100 text-cyan-800",
  user_deleted: "bg-red-100 text-red-800",
  team_created: "bg-indigo-100 text-indigo-800",
  team_updated: "bg-violet-100 text-violet-800",
  team_deleted: "bg-rose-100 text-rose-800",
};

const ENTITY_COLORS: Record<string, string> = {
  user: "bg-slate-100 text-slate-800",
  team: "bg-amber-100 text-amber-800",
  team_member: "bg-lime-100 text-lime-800",
  role: "bg-fuchsia-100 text-fuchsia-800",
  manager: "bg-teal-100 text-teal-800",
};

export function AuditLogViewer({
  logs,
  isLoading = false,
  onExport,
}: AuditLogViewerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterAction, setFilterAction] = useState<string>("");
  const [filterEntity, setFilterEntity] = useState<string>("");

  const filteredLogs = logs.filter(log => {
    const matchesSearch =
      searchTerm === "" ||
      log.entity_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = filterAction === "" || log.action === filterAction;
    const matchesEntity =
      filterEntity === "" || log.entity_type === filterEntity;

    return matchesSearch && matchesAction && matchesEntity;
  });

  const handleExport = () => {
    try {
      const headers = [
        "Date",
        "User",
        "Action",
        "Entity Type",
        "Entity Name",
        "Changes",
      ];
      const rows = filteredLogs.map(log => [
        new Date(log.created_at).toLocaleString(),
        log.user?.name || "Unknown",
        log.action,
        log.entity_type,
        log.entity_name || "-",
        JSON.stringify(log.changes || {}),
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(",")),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("Audit logs exported successfully");
    } catch (error) {
      toast.error("Failed to export audit logs");
    }
  };

  const uniqueActions = [...new Set(logs.map(l => l.action))];
  const uniqueEntities = [...new Set(logs.map(l => l.entity_type))];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Audit Logs</h2>
          <p className="text-muted-foreground mt-1">
            Track all team management activities and changes
          </p>
        </div>
        <Button onClick={handleExport} variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Search</label>
            <Input
              placeholder="Search by user, entity name, or action..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Action</label>
              <select
                value={filterAction}
                onChange={e => setFilterAction(e.target.value)}
                className="w-full px-3 py-2 border rounded-md text-sm"
              >
                <option value="">All Actions</option>
                {uniqueActions.map(action => (
                  <option key={action} value={action}>
                    {action.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Entity Type
              </label>
              <select
                value={filterEntity}
                onChange={e => setFilterEntity(e.target.value)}
                className="w-full px-3 py-2 border rounded-md text-sm"
              >
                <option value="">All Entities</option>
                {uniqueEntities.map(entity => (
                  <option key={entity} value={entity}>
                    {entity}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(searchTerm || filterAction || filterEntity) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setFilterAction("");
                setFilterEntity("");
              }}
              className="gap-2"
            >
              <X className="h-4 w-4" />
              Clear Filters
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Log</CardTitle>
          <CardDescription>
            Showing {filteredLogs.length} of {logs.length} entries
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">
              Loading audit logs...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No audit logs found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-semibold">
                      Date & Time
                    </th>
                    <th className="text-left py-3 px-4 font-semibold">User</th>
                    <th className="text-left py-3 px-4 font-semibold">
                      Action
                    </th>
                    <th className="text-left py-3 px-4 font-semibold">
                      Entity
                    </th>
                    <th className="text-left py-3 px-4 font-semibold">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map(log => (
                    <tr key={log.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-600">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">
                          {log.user?.name || "Unknown"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {log.user?.email}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          className={`${ACTION_COLORS[log.action] || "bg-gray-100 text-gray-800"}`}
                        >
                          {log.action.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Badge
                            className={`${ENTITY_COLORS[log.entity_type] || "bg-gray-100 text-gray-800"}`}
                          >
                            {log.entity_type}
                          </Badge>
                          {log.entity_name && (
                            <span className="text-gray-600">
                              {log.entity_name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {log.changes && (
                          <details className="cursor-pointer">
                            <summary className="text-blue-600 hover:underline">
                              View Changes
                            </summary>
                            <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto max-h-32">
                              {JSON.stringify(log.changes, null, 2)}
                            </pre>
                          </details>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
