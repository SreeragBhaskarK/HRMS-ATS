import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { TeamHierarchyTree } from "./TeamHierarchyTree";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: string;
  subordinates?: TeamMember[];
}

interface TeamHierarchyDashboardProps {
  managerId?: number;
  onEditMember?: (member: TeamMember) => void;
}

export function TeamHierarchyDashboard({
  managerId,
  onEditMember,
}: TeamHierarchyDashboardProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch manager hierarchy
  const {
    data: hierarchy,
    isLoading,
    error,
    refetch,
  } = trpc.teams.getManagerHierarchy.useQuery(
    { managerId },
    { enabled: !!managerId }
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  // Calculate statistics
  const stats = {
    totalTeamLeads: hierarchy?.length || 0,
    totalAgents:
      hierarchy?.reduce((sum, tl) => sum + (tl.subordinates?.length || 0), 0) ||
      0,
    totalMembers:
      1 +
      (hierarchy?.length || 0) +
      (hierarchy?.reduce(
        (sum, tl) => sum + (tl.subordinates?.length || 0),
        0
      ) || 0),
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalMembers}</div>
            <p className="text-xs text-gray-500 mt-1">Including manager</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Team Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTeamLeads}</div>
            <p className="text-xs text-gray-500 mt-1">Direct reports</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Agents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAgents}</div>
            <p className="text-xs text-gray-500 mt-1">Team members</p>
          </CardContent>
        </Card>
      </div>

      {/* Hierarchy Tree */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Organization Chart</h2>
            <p className="text-sm text-gray-600">
              Click on members to edit or reassign
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="gap-2"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Failed to load team hierarchy. Please try again.
            </AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <Card>
            <CardContent className="py-12">
              <div className="flex items-center justify-center gap-2 text-gray-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading team hierarchy...
              </div>
            </CardContent>
          </Card>
        ) : (
          <TeamHierarchyTree
            data={hierarchy || []}
            onEditMember={onEditMember}
            isLoading={isLoading}
          />
        )}
      </div>

      {/* Legend */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Role Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Badge className="bg-purple-100 text-purple-800">Manager</Badge>
              <span className="text-sm text-gray-600">Department head</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-blue-100 text-blue-800">Team Lead</Badge>
              <span className="text-sm text-gray-600">Team supervisor</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-green-100 text-green-800">Agent</Badge>
              <span className="text-sm text-gray-600">Team member</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
