import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Users, Edit2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: string;
  subordinates?: TeamMember[];
}

interface TeamHierarchyTreeProps {
  data: TeamMember[];
  onEditMember?: (member: TeamMember) => void;
  isLoading?: boolean;
}

function TreeNode({
  member,
  level = 0,
  onEditMember,
}: {
  member: TeamMember;
  level?: number;
  onEditMember?: (member: TeamMember) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasSubordinates = member.subordinates && member.subordinates.length > 0;
  const subordinateCount = member.subordinates?.length || 0;

  const getRoleColor = (role: string) => {
    switch (role) {
      case "manager":
        return "bg-purple-100 text-purple-800";
      case "team_lead":
        return "bg-blue-100 text-blue-800";
      case "agent":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "team_lead":
        return "Team Lead";
      case "agent":
        return "Agent";
      default:
        return role.charAt(0).toUpperCase() + role.slice(1);
    }
  };

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "flex items-center gap-3 p-3 rounded-lg border transition-colors",
          level === 0
            ? "bg-slate-50 border-slate-200"
            : "bg-white border-gray-200 hover:bg-gray-50"
        )}
      >
        {hasSubordinates && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:bg-gray-200 rounded"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        )}
        {!hasSubordinates && <div className="w-6" />}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium truncate">{member.name}</span>
            <Badge className={getRoleColor(member.role)} variant="secondary">
              {getRoleLabel(member.role)}
            </Badge>
          </div>
          <p className="text-sm text-gray-500 truncate">{member.email}</p>
        </div>

        {subordinateCount > 0 && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Users className="h-4 w-4" />
            <span>{subordinateCount}</span>
          </div>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEditMember?.(member)}
          className="ml-auto"
        >
          <Edit2 className="h-4 w-4" />
        </Button>
      </div>

      {isExpanded && hasSubordinates && (
        <div className="ml-6 pl-4 border-l-2 border-gray-200 space-y-2">
          {member.subordinates!.map(subordinate => (
            <TreeNode
              key={subordinate.id}
              member={subordinate}
              level={level + 1}
              onEditMember={onEditMember}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function TeamHierarchyTree({
  data,
  onEditMember,
  isLoading = false,
}: TeamHierarchyTreeProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Team Hierarchy</CardTitle>
          <CardDescription>
            Organizational structure with team members
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            Loading team hierarchy...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Team Hierarchy</CardTitle>
          <CardDescription>
            Organizational structure with team members
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            No team hierarchy data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Team Hierarchy</CardTitle>
        <CardDescription>
          Organizational structure with team members and quick assignment
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {data.map(manager => (
            <TreeNode
              key={manager.id}
              member={manager}
              level={0}
              onEditMember={onEditMember}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
