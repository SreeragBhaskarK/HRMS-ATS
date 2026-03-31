import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { CRMLayout } from "@/components/CRMLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
  Plus,
  Users,
  MoreVertical,
  Edit,
  Trash2,
  Crown,
  UserPlus,
  UserMinus,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";

// ─── Team Form Dialog ─────────────────────────────────────────────────────────
function TeamFormDialog({
  open,
  onClose,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  initial?: { id: number; name: string; description: string | null } | null;
}) {
  const utils = trpc.useUtils();
  const isEdit = !!initial?.id;
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");

  const createMutation = trpc.teams.create.useMutation({
    onSuccess: () => {
      toast.success("Team created");
      utils.teams.list.invalidate();
      onClose();
    },
    onError: e => toast.error(e.message),
  });

  const updateMutation = trpc.teams.update.useMutation({
    onSuccess: () => {
      toast.success("Team updated");
      utils.teams.list.invalidate();
      onClose();
    },
    onError: e => toast.error(e.message),
  });

  const handleSubmit = () => {
    if (!name.trim()) return toast.error("Team name is required");
    if (isEdit && initial?.id) {
      updateMutation.mutate({ id: initial.id, name, description });
    } else {
      createMutation.mutate({ name, description });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Team" : "Create Team"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Team Name *</Label>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Sales Team A"
              className="mt-1"
            />
          </div>
          <div>
            <Label>Description</Label>
            <Input
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Optional description"
              className="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending ? "Saving..." : isEdit ? "Save Changes" : "Create Team"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Add Member Dialog ────────────────────────────────────────────────────────
function AddMemberDialog({
  open,
  onClose,
  teamId,
  existingUserIds,
}: {
  open: boolean;
  onClose: () => void;
  teamId: number;
  existingUserIds: number[];
}) {
  const utils = trpc.useUtils();
  const { data: usersWithRoles = [] } =
    trpc.customRoles.listUsersWithRoles.useQuery();
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [memberRole, setMemberRole] = useState<"member" | "lead">("member");

  const addMutation = trpc.teams.addMember.useMutation({
    onSuccess: () => {
      toast.success("Member added");
      utils.teams.get.invalidate({ id: teamId });
      onClose();
    },
    onError: e => toast.error(e.message),
  });

  const availableUsers = usersWithRoles.filter(
    u => !existingUserIds.includes(u.id)
  );

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Team Member</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Select User</Label>
            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Choose a user..." />
              </SelectTrigger>
              <SelectContent>
                {availableUsers.map(u => (
                  <SelectItem key={u.id} value={u.id.toString()}>
                    <div>
                      <div className="font-medium">{u.name}</div>
                      <div className="text-xs text-gray-400">
                        {u.email} · {u.role}
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Team Role</Label>
            <Select
              value={memberRole}
              onValueChange={v => setMemberRole(v as "member" | "lead")}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="lead">Team Lead</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (!selectedUserId) return toast.error("Select a user");
              addMutation.mutate({
                teamId,
                userId: parseInt(selectedUserId),
                memberRole,
              });
            }}
            disabled={addMutation.isPending || !selectedUserId}
          >
            {addMutation.isPending ? "Adding..." : "Add Member"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Team Detail View ─────────────────────────────────────────────────────────
function TeamDetail({
  teamId,
  onBack,
}: {
  teamId: number;
  onBack: () => void;
}) {
  const utils = trpc.useUtils();
  const { data: team, isLoading } = trpc.teams.get.useQuery({ id: teamId });
  const [showAddMember, setShowAddMember] = useState(false);

  const removeMutation = trpc.teams.removeMember.useMutation({
    onSuccess: () => {
      toast.success("Member removed");
      utils.teams.get.invalidate({ id: teamId });
    },
    onError: e => toast.error(e.message),
  });

  const setLeadMutation = trpc.teams.setTeamLead.useMutation({
    onSuccess: () => {
      toast.success("Team Lead updated");
      utils.teams.get.invalidate({ id: teamId });
    },
    onError: e => toast.error(e.message),
  });

  if (isLoading)
    return <div className="p-8 text-center text-gray-400">Loading team...</div>;
  if (!team)
    return <div className="p-8 text-center text-gray-400">Team not found</div>;

  const members = team.members || [];
  const existingUserIds = members.map((m: any) => m.userId);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{team.name}</h1>
          {team.description && (
            <p className="text-sm text-gray-500">{team.description}</p>
          )}
        </div>
        <div className="ml-auto">
          <Button onClick={() => setShowAddMember(true)}>
            <UserPlus className="w-4 h-4 mr-2" /> Add Member
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Members ({members.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No members yet. Add members to get started.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {members.map((m: any) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 p-3 rounded-lg border bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={m.userAvatarUrl} />
                    <AvatarFallback>{m.userName?.[0] ?? "?"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{m.userName}</span>
                      {m.memberRole === "lead" && (
                        <Badge className="bg-amber-100 text-amber-700 gap-1 text-xs">
                          <Crown className="w-3 h-3" /> Team Lead
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-gray-400">
                      {m.userEmail} · {m.userRole}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {m.memberRole !== "lead" && (
                        <DropdownMenuItem
                          onClick={() =>
                            setLeadMutation.mutate({ teamId, userId: m.userId })
                          }
                        >
                          <Crown className="w-4 h-4 mr-2 text-amber-500" /> Set
                          as Team Lead
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => {
                          if (!confirm(`Remove ${m.userName} from this team?`))
                            return;
                          removeMutation.mutate({ teamId, userId: m.userId });
                        }}
                      >
                        <UserMinus className="w-4 h-4 mr-2" /> Remove from Team
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showAddMember && (
        <AddMemberDialog
          open={showAddMember}
          onClose={() => setShowAddMember(false)}
          teamId={teamId}
          existingUserIds={existingUserIds}
        />
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminTeams() {
  const utils = trpc.useUtils();
  const { data: teams = [], isLoading } = trpc.teams.list.useQuery();
  const [showForm, setShowForm] = useState(false);
  const [editTeam, setEditTeam] = useState<(typeof teams)[0] | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);

  const deleteMutation = trpc.teams.delete.useMutation({
    onSuccess: () => {
      toast.success("Team deleted");
      utils.teams.list.invalidate();
    },
    onError: e => toast.error(e.message),
  });

  if (selectedTeamId) {
    return (
      <CRMLayout>
        <TeamDetail
          teamId={selectedTeamId}
          onBack={() => setSelectedTeamId(null)}
        />
      </CRMLayout>
    );
  }

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="w-6 h-6 text-green-600" />
              Teams
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Organize users into teams for hierarchical data access control
            </p>
          </div>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4 mr-2" /> New Team
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="h-32 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : teams.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No teams yet</p>
            <p className="text-sm mt-1">
              Create teams to organize users and apply hierarchical data
              visibility
            </p>
            <Button className="mt-4" onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" /> Create Team
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map(team => (
              <Card
                key={team.id}
                className="cursor-pointer hover:shadow-md transition-shadow group"
                onClick={() => setSelectedTeamId(team.id)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base flex items-center gap-2">
                        {team.name}
                        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                      </CardTitle>
                      {team.description && (
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {team.description}
                        </p>
                      )}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          onClick={e => e.stopPropagation()}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={e => {
                            e.stopPropagation();
                            setEditTeam(team);
                          }}
                        >
                          <Edit className="w-4 h-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={e => {
                            e.stopPropagation();
                            if (!confirm(`Delete team "${team.name}"?`)) return;
                            deleteMutation.mutate({ id: team.id });
                          }}
                        >
                          <Trash2 className="w-4 h-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Users className="w-4 h-4" />
                    <span>
                      {(team as any).memberCount ?? 0} member
                      {(team as any).memberCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Created {new Date(team.createdAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <TeamFormDialog
          open={showForm}
          onClose={() => setShowForm(false)}
          initial={null}
        />
      )}
      {editTeam && (
        <TeamFormDialog
          open={!!editTeam}
          onClose={() => setEditTeam(null)}
          initial={editTeam}
        />
      )}
    </CRMLayout>
  );
}
