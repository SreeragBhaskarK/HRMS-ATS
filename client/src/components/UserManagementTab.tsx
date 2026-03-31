import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  XCircle,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { CreateUserModal } from "./CreateUserModal";
import { CSVImportModal } from "./CSVImportModal";

interface User {
  id: number;
  name: string | null;
  email: string | null;
  role: string;
  department: string | null;
  managerId: number | null;
  teamLeadId: number | null;
  inTraining: boolean;
  isActive: boolean;
  createdAt: Date;
}

export function UserManagementTab() {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCSVImport, setShowCSVImport] = useState(false);

  // Fetch users list
  const {
    data: usersData,
    isLoading: isLoadingUsers,
    refetch: refetchUsers,
  } = trpc.users.list.useQuery(
    {
      search: searchQuery,
      role: roleFilter || undefined,
      isActive:
        statusFilter === "active"
          ? true
          : statusFilter === "inactive"
            ? false
            : undefined,
      limit: 100,
      offset: 0,
    },
    { enabled: true }
  );

  const users = usersData?.data || [];

  // Mutations
  const deleteUserMutation = trpc.users.delete.useMutation({
    onSuccess: () => {
      toast.success("User deleted successfully");
      refetchUsers();
      setSelectedUser(null);
    },
    onError: error => {
      toast.error(error.message || "Failed to delete user");
    },
  });

  const changeStatusMutation = trpc.users.changeStatus.useMutation({
    onSuccess: () => {
      toast.success("User status updated");
      refetchUsers();
      if (selectedUser) {
        setSelectedUser({ ...selectedUser, isActive: !selectedUser.isActive });
      }
    },
    onError: error => {
      toast.error(error.message || "Failed to update status");
    },
  });

  const bulkDeleteMutation = trpc.users.bulkDelete.useMutation({
    onSuccess: () => {
      toast.success(`Deleted ${selectedUsers.length} users`);
      setSelectedUsers([]);
      refetchUsers();
    },
    onError: error => {
      toast.error(error.message || "Failed to delete users");
    },
  });

  const bulkChangeStatusMutation = trpc.users.bulkChangeStatus.useMutation({
    onSuccess: () => {
      toast.success("User statuses updated");
      setSelectedUsers([]);
      refetchUsers();
    },
    onError: error => {
      toast.error(error.message || "Failed to update statuses");
    },
  });

  const handleCreateUserSuccess = () => {
    refetchUsers();
    setShowCreateModal(false);
  };

  // Handlers
  const handleSelectUser = (userId: number) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users.map(u => u.id));
    }
  };

  const handleDeleteUser = (userId: number) => {
    if (confirm("Are you sure you want to delete this user?")) {
      deleteUserMutation.mutate({ userId });
    }
  };

  const handleToggleStatus = (userId: number, currentStatus: boolean) => {
    changeStatusMutation.mutate({ userId, isActive: !currentStatus });
  };

  const handleBulkDelete = () => {
    if (confirm(`Delete ${selectedUsers.length} users?`)) {
      bulkDeleteMutation.mutate({ userIds: selectedUsers });
    }
  };

  const handleBulkChangeStatus = (isActive: boolean) => {
    bulkChangeStatusMutation.mutate({ userIds: selectedUsers, isActive });
  };

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      admin: "bg-red-100 text-red-800",
      manager: "bg-blue-100 text-blue-800",
      team_lead: "bg-purple-100 text-purple-800",
      trainer: "bg-green-100 text-green-800",
      staff: "bg-gray-100 text-gray-800",
      agent: "bg-yellow-100 text-yellow-800",
    };
    return colors[role] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      {/* Header with Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Users</h2>
          <p className="text-gray-600 mt-1">
            Manage system users and their roles
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateModal(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add User
          </Button>
          <Button
            onClick={() => setShowCSVImport(true)}
            variant="outline"
            className="gap-2"
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
        </div>
      </div>

      {/* Create User Modal */}
      <CreateUserModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onSuccess={handleCreateUserSuccess}
      />

      {/* CSV Import Modal */}
      <CSVImportModal
        isOpen={showCSVImport}
        onClose={() => setShowCSVImport(false)}
        onSuccess={() => {
          refetchUsers();
          setShowCSVImport(false);
        }}
      />

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-40">
              <label className="text-sm font-medium mb-2 block">Role</label>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All roles</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="team_lead">Team Lead</SelectItem>
                  <SelectItem value="trainer">Trainer</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                  <SelectItem value="agent">Agent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-40">
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      {selectedUsers.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="font-medium">
                {selectedUsers.length} users selected
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkChangeStatus(true)}
                >
                  Activate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkChangeStatus(false)}
                >
                  Deactivate
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleBulkDelete}
                >
                  Delete
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Users Table */}
      <Card>
        <CardContent className="pt-6">
          {isLoadingUsers ? (
            <div className="text-center py-8">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No users found</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={
                          selectedUsers.length === users.length &&
                          users.length > 0
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Training</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map(user => (
                    <TableRow
                      key={user.id}
                      className="cursor-pointer hover:bg-gray-50"
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedUsers.includes(user.id)}
                          onCheckedChange={() => handleSelectUser(user.id)}
                          onClick={e => e.stopPropagation()}
                        />
                      </TableCell>
                      <TableCell
                        className="font-medium"
                        onClick={() => setSelectedUser(user)}
                      >
                        {user.name || "-"}
                      </TableCell>
                      <TableCell onClick={() => setSelectedUser(user)}>
                        {user.email || "-"}
                      </TableCell>
                      <TableCell onClick={() => setSelectedUser(user)}>
                        <Badge className={getRoleColor(user.role)}>
                          {user.role.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell onClick={() => setSelectedUser(user)}>
                        {user.department || "-"}
                      </TableCell>
                      <TableCell onClick={() => setSelectedUser(user)}>
                        <div className="flex items-center gap-2">
                          {user.isActive ? (
                            <>
                              <CheckCircle className="h-4 w-4 text-green-600" />
                              <span className="text-sm">Active</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-red-600" />
                              <span className="text-sm">Inactive</span>
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell onClick={() => setSelectedUser(user)}>
                        {user.inTraining ? (
                          <Badge variant="secondary">In Training</Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedUser(user)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteUser(user.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* User Detail Panel */}
      {selectedUser && (
        <Card>
          <CardHeader>
            <CardTitle>Edit User</CardTitle>
            <CardDescription>
              {selectedUser.name} ({selectedUser.email})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="basic" className="space-y-4">
              <TabsList>
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="hierarchy">Hierarchy</TabsTrigger>
                <TabsTrigger value="training">Training</TabsTrigger>
              </TabsList>

              {/* Basic Info Tab */}
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Name</label>
                    <Input
                      value={selectedUser.name || ""}
                      readOnly
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Email</label>
                    <Input
                      value={selectedUser.email || ""}
                      readOnly
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Role</label>
                    <Input
                      value={selectedUser.role}
                      readOnly
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Department</label>
                    <Input
                      value={selectedUser.department || ""}
                      readOnly
                      className="mt-1"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() =>
                      handleToggleStatus(selectedUser.id, selectedUser.isActive)
                    }
                    variant={selectedUser.isActive ? "destructive" : "default"}
                  >
                    {selectedUser.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </TabsContent>

              {/* Hierarchy Tab */}
              <TabsContent value="hierarchy" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Manager ID</label>
                    <Input
                      value={selectedUser.managerId || ""}
                      readOnly
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Team Lead ID</label>
                    <Input
                      value={selectedUser.teamLeadId || ""}
                      readOnly
                      className="mt-1"
                    />
                  </div>
                </div>
              </TabsContent>

              {/* Training Tab */}
              <TabsContent value="training" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">In Training</label>
                    <Input
                      value={selectedUser.inTraining ? "Yes" : "No"}
                      readOnly
                      className="mt-1"
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
