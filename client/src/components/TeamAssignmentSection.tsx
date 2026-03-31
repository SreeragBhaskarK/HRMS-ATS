import { useState, useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface TeamAssignmentSectionProps {
  userId: number;
  userRole?: string;
  currentManagerId?: number | null;
  onManagerAssigned?: (managerId: number | null) => void;
}

export function TeamAssignmentSection({
  userId,
  userRole,
  currentManagerId,
  onManagerAssigned,
}: TeamAssignmentSectionProps) {
  const [selectedManagerId, setSelectedManagerId] = useState<string>(
    currentManagerId ? currentManagerId.toString() : ""
  );
  const [isLoading, setIsLoading] = useState(false);

  // Fetch available managers
  const { data: managers, isLoading: managersLoading } =
    trpc.teams.getAvailableManagers.useQuery();

  // Fetch available team leads
  const { data: teamLeads, isLoading: teamLeadsLoading } =
    trpc.teams.getAvailableTeamLeads.useQuery();

  // Assign manager mutation
  const assignManagerMutation = trpc.teams.assignManager.useMutation({
    onSuccess: () => {
      onManagerAssigned?.(
        selectedManagerId ? parseInt(selectedManagerId) : null
      );
    },
    onError: error => {
      console.error("Failed to assign manager:", error);
    },
  });

  const handleManagerChange = async (managerId: string) => {
    setSelectedManagerId(managerId);
    setIsLoading(true);

    try {
      await assignManagerMutation.mutateAsync({
        userId,
        managerId: managerId ? parseInt(managerId) : null,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Determine which options to show based on user role
  const showManagerAssignment =
    userRole === "team_lead" || userRole === "agent";
  const showTeamLeadAssignment = userRole === "agent";

  if (!showManagerAssignment) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Team Assignment</CardTitle>
        <CardDescription>
          {userRole === "agent"
            ? "Assign this agent to a manager or team lead"
            : "Assign this team lead to a manager"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Manager Assignment */}
        <div className="space-y-2">
          <Label htmlFor="manager-select">
            {userRole === "agent"
              ? "Assign to Manager/Team Lead"
              : "Assign to Manager"}
          </Label>
          <Select
            value={selectedManagerId}
            onValueChange={handleManagerChange}
            disabled={isLoading || managersLoading || teamLeadsLoading}
          >
            <SelectTrigger id="manager-select">
              <SelectValue placeholder="Select a manager..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">None</SelectItem>
              {/* Show managers */}
              {managers && managers.length > 0 && (
                <>
                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                    Managers
                  </div>
                  {managers.map(manager => (
                    <SelectItem key={manager.id} value={manager.id.toString()}>
                      {manager.name} ({manager.email})
                    </SelectItem>
                  ))}
                </>
              )}

              {/* Show team leads only for agents */}
              {showTeamLeadAssignment && teamLeads && teamLeads.length > 0 && (
                <>
                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                    Team Leads
                  </div>
                  {teamLeads.map(teamLead => (
                    <SelectItem
                      key={teamLead.id}
                      value={teamLead.id.toString()}
                    >
                      {teamLead.name} ({teamLead.email})
                    </SelectItem>
                  ))}
                </>
              )}
            </SelectContent>
          </Select>

          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Updating assignment...
            </div>
          )}

          {assignManagerMutation.isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {assignManagerMutation.error?.message ||
                  "Failed to assign manager"}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Info message */}
        {selectedManagerId && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This {userRole} will only see data and leads assigned to them or
              their team.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
