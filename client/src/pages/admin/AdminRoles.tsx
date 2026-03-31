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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Plus,
  Shield,
  MoreVertical,
  Edit,
  Trash2,
  Lock,
  Eye,
  Globe,
  Users,
  User,
  CheckSquare,
  Square,
} from "lucide-react";

const MODULES = [
  { key: "leads", label: "Leads" },
  { key: "contracts", label: "Contracts" },
  { key: "tasks", label: "Tasks" },
  { key: "notes", label: "Notes" },
  { key: "reports", label: "Reports" },
  { key: "customers", label: "Customers" },
  { key: "meetings", label: "Meetings" },
  { key: "invoices", label: "Invoices" },
];

const PERMISSIONS = ["view", "create", "edit", "delete"] as const;

type ModuleAccess = Record<
  string,
  { view: boolean; create: boolean; edit: boolean; delete: boolean }
>;

function defaultModuleAccess(): ModuleAccess {
  return Object.fromEntries(
    MODULES.map(m => [
      m.key,
      { view: false, create: false, edit: false, delete: false },
    ])
  );
}

function parseModuleAccess(raw: string | null): ModuleAccess {
  try {
    const parsed = JSON.parse(raw || "{}");
    const result = defaultModuleAccess();
    for (const m of MODULES) {
      if (parsed[m.key]) {
        result[m.key] = {
          view: !!parsed[m.key].view,
          create: !!parsed[m.key].create,
          edit: !!parsed[m.key].edit,
          delete: !!parsed[m.key].delete,
        };
      }
    }
    return result;
  } catch {
    return defaultModuleAccess();
  }
}

function DataScopeBadge({ scope }: { scope: string }) {
  if (scope === "global")
    return (
      <Badge className="bg-green-100 text-green-700 gap-1">
        <Globe className="w-3 h-3" />
        Global
      </Badge>
    );
  if (scope === "team")
    return (
      <Badge className="bg-green-100 text-green-700 gap-1">
        <Users className="w-3 h-3" />
        Team
      </Badge>
    );
  return (
    <Badge className="bg-gray-100 text-gray-700 gap-1">
      <User className="w-3 h-3" />
      Own Only
    </Badge>
  );
}

// ─── Role Form Dialog ─────────────────────────────────────────────────────────
function RoleFormDialog({
  open,
  onClose,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  initial?: {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    dataScope: string;
    moduleAccess: string | null;
  } | null;
}) {
  const utils = trpc.useUtils();
  const isEdit = !!initial?.id;

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [dataScope, setDataScope] = useState<"own" | "team" | "global">(
    (initial?.dataScope as "own" | "team" | "global") ?? "own"
  );
  const [moduleAccess, setModuleAccess] = useState<ModuleAccess>(
    parseModuleAccess(initial?.moduleAccess ?? null)
  );

  const createMutation = trpc.customRoles.create.useMutation({
    onSuccess: () => {
      toast.success("Role created");
      utils.customRoles.list.invalidate();
      onClose();
    },
    onError: e => toast.error(e.message),
  });

  const updateMutation = trpc.customRoles.update.useMutation({
    onSuccess: () => {
      toast.success("Role updated");
      utils.customRoles.list.invalidate();
      onClose();
    },
    onError: e => toast.error(e.message),
  });

  const togglePermission = (
    module: string,
    perm: (typeof PERMISSIONS)[number]
  ) => {
    setModuleAccess(prev => ({
      ...prev,
      [module]: { ...prev[module], [perm]: !prev[module]?.[perm] },
    }));
  };

  const toggleAllForModule = (module: string) => {
    const current = moduleAccess[module];
    const allOn = PERMISSIONS.every(p => current?.[p]);
    setModuleAccess(prev => ({
      ...prev,
      [module]: Object.fromEntries(
        PERMISSIONS.map(p => [p, !allOn])
      ) as ModuleAccess[string],
    }));
  };

  const handleSubmit = () => {
    if (!name.trim()) return toast.error("Name is required");
    if (!slug.trim()) return toast.error("Slug is required");
    if (!/^[a-z0-9-]+$/.test(slug))
      return toast.error(
        "Slug must be lowercase letters, numbers, and hyphens"
      );

    if (isEdit && initial?.id) {
      updateMutation.mutate({
        id: initial.id,
        name,
        description,
        dataScope,
        moduleAccess,
      });
    } else {
      createMutation.mutate({
        name,
        slug,
        description,
        dataScope,
        moduleAccess,
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Role" : "Create Custom Role"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Role Name *</Label>
              <Input
                value={name}
                onChange={e => {
                  setName(e.target.value);
                  if (!isEdit)
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/\s+/g, "-")
                        .replace(/[^a-z0-9-]/g, "")
                    );
                }}
                placeholder="e.g. Senior Recruiter"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Slug *</Label>
              <Input
                value={slug}
                onChange={e =>
                  setSlug(
                    e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                  )
                }
                placeholder="e.g. senior-recruiter"
                className="mt-1"
                disabled={isEdit}
              />
              {isEdit && (
                <p className="text-xs text-gray-400 mt-0.5">
                  Slug cannot be changed after creation
                </p>
              )}
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Input
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Brief description of this role's responsibilities"
              className="mt-1"
            />
          </div>

          <div>
            <Label>Data Visibility Scope</Label>
            <Select
              value={dataScope}
              onValueChange={v => setDataScope(v as typeof dataScope)}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="own">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    <div>
                      <div className="font-medium">Own Data Only</div>
                      <div className="text-xs text-gray-500">
                        User sees only leads assigned to them
                      </div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="team">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <div>
                      <div className="font-medium">Team Level</div>
                      <div className="text-xs text-gray-500">
                        User sees all data within their team(s)
                      </div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="global">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    <div>
                      <div className="font-medium">Global Access</div>
                      <div className="text-xs text-gray-500">
                        User sees all data across all teams
                      </div>
                    </div>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Module Access Matrix */}
          <div>
            <Label className="mb-2 block">Module Permissions</Label>
            <div className="border rounded-md overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50 dark:bg-gray-800">
                    <TableHead className="w-36">Module</TableHead>
                    {PERMISSIONS.map(p => (
                      <TableHead
                        key={p}
                        className="text-center capitalize w-20"
                      >
                        {p}
                      </TableHead>
                    ))}
                    <TableHead className="text-center w-20">All</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MODULES.map(m => {
                    const access = moduleAccess[m.key] ?? {
                      view: false,
                      create: false,
                      edit: false,
                      delete: false,
                    };
                    const allOn = PERMISSIONS.every(p => access[p]);
                    return (
                      <TableRow key={m.key}>
                        <TableCell className="font-medium text-sm">
                          {m.label}
                        </TableCell>
                        {PERMISSIONS.map(p => (
                          <TableCell key={p} className="text-center">
                            <button
                              type="button"
                              onClick={() => togglePermission(m.key, p)}
                              className={`w-5 h-5 rounded transition-colors ${
                                access[p]
                                  ? "text-green-600"
                                  : "text-gray-300 hover:text-gray-400"
                              }`}
                            >
                              {access[p] ? (
                                <CheckSquare className="w-5 h-5" />
                              ) : (
                                <Square className="w-5 h-5" />
                              )}
                            </button>
                          </TableCell>
                        ))}
                        <TableCell className="text-center">
                          <button
                            type="button"
                            onClick={() => toggleAllForModule(m.key)}
                            className={`w-5 h-5 rounded transition-colors ${
                              allOn
                                ? "text-green-600"
                                : "text-gray-300 hover:text-gray-400"
                            }`}
                          >
                            {allOn ? (
                              <CheckSquare className="w-5 h-5" />
                            ) : (
                              <Square className="w-5 h-5" />
                            )}
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending ? "Saving..." : isEdit ? "Save Changes" : "Create Role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Assign Role Dialog ───────────────────────────────────────────────────────
function AssignRoleDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const utils = trpc.useUtils();
  const { data: usersWithRoles = [] } =
    trpc.customRoles.listUsersWithRoles.useQuery();
  const { data: roles = [] } = trpc.customRoles.list.useQuery();

  const assignMutation = trpc.customRoles.assignToUser.useMutation({
    onSuccess: () => {
      toast.success("Role assigned");
      utils.customRoles.listUsersWithRoles.invalidate();
    },
    onError: e => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assign Custom Roles to Users</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <p className="text-sm text-gray-500">
            Assign a custom role to each user. Custom roles define data
            visibility scope and module permissions.
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>System Role</TableHead>
                <TableHead>Custom Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersWithRoles.map(u => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium text-sm">{u.name}</div>
                      <div className="text-xs text-gray-400">{u.email}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={u.customRole?.customRoleId?.toString() ?? "none"}
                      onValueChange={v => {
                        assignMutation.mutate({
                          userId: u.id,
                          customRoleId: v === "none" ? null : parseInt(v),
                        });
                      }}
                    >
                      <SelectTrigger className="w-44">
                        <SelectValue placeholder="No custom role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No custom role</SelectItem>
                        {roles.map(r => (
                          <SelectItem key={r.id} value={r.id.toString()}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminRoles() {
  const utils = trpc.useUtils();
  const { data: roles = [], isLoading } = trpc.customRoles.list.useQuery();
  const [showForm, setShowForm] = useState(false);
  const [editRole, setEditRole] = useState<(typeof roles)[0] | null>(null);
  const [showAssign, setShowAssign] = useState(false);

  const deleteMutation = trpc.customRoles.delete.useMutation({
    onSuccess: () => {
      toast.success("Role deleted");
      utils.customRoles.list.invalidate();
    },
    onError: e => toast.error(e.message),
  });

  const handleDelete = (id: number, name: string, isSystem: boolean) => {
    if (isSystem) return toast.error("System roles cannot be deleted");
    if (
      !confirm(`Delete role "${name}"? This will unassign it from all users.`)
    )
      return;
    deleteMutation.mutate({ id });
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Shield className="w-6 h-6 text-green-600" />
              Custom Roles
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Define roles with specific module permissions and data visibility
              scopes
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowAssign(true)}>
              <Users className="w-4 h-4 mr-2" />
              Assign Roles
            </Button>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              New Role
            </Button>
          </div>
        </div>

        {/* Scope legend */}
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              scope: "own",
              icon: User,
              title: "Own Data Only",
              desc: "User sees only leads assigned to them",
            },
            {
              scope: "team",
              icon: Users,
              title: "Team Level",
              desc: "User sees all data within their team(s)",
            },
            {
              scope: "global",
              icon: Globe,
              title: "Global Access",
              desc: "User sees all data across all teams",
            },
          ].map(({ scope, icon: Icon, title, desc }) => (
            <Card key={scope} className="border-dashed">
              <CardContent className="pt-4 pb-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20">
                    <Icon className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Roles Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              All Roles ({roles.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-gray-400">
                Loading roles...
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Data Scope</TableHead>
                    <TableHead>Module Access</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.map(role => {
                    let access: ModuleAccess = {};
                    try {
                      access = JSON.parse(role.moduleAccess || "{}");
                    } catch {}
                    const enabledModules = MODULES.filter(
                      m => access[m.key]?.view
                    ).map(m => m.label);

                    return (
                      <TableRow key={role.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{role.name}</div>
                            {role.description && (
                              <div className="text-xs text-gray-400 truncate max-w-48">
                                {role.description}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <code className="text-xs bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
                            {role.slug}
                          </code>
                        </TableCell>
                        <TableCell>
                          <DataScopeBadge scope={role.dataScope} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {enabledModules.length === 0 ? (
                              <span className="text-xs text-gray-400">
                                No access
                              </span>
                            ) : enabledModules.length > 4 ? (
                              <>
                                {enabledModules.slice(0, 3).map(m => (
                                  <Badge
                                    key={m}
                                    variant="secondary"
                                    className="text-xs"
                                  >
                                    {m}
                                  </Badge>
                                ))}
                                <Badge variant="secondary" className="text-xs">
                                  +{enabledModules.length - 3} more
                                </Badge>
                              </>
                            ) : (
                              enabledModules.map(m => (
                                <Badge
                                  key={m}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {m}
                                </Badge>
                              ))
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {role.isSystem ? (
                            <Badge
                              variant="outline"
                              className="gap-1 text-amber-600 border-amber-300"
                            >
                              <Lock className="w-3 h-3" /> System
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-gray-500">
                              Custom
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => setEditRole(role)}
                              >
                                <Edit className="w-4 h-4 mr-2" /> Edit
                              </DropdownMenuItem>
                              {!role.isSystem && (
                                <DropdownMenuItem
                                  className="text-red-600"
                                  onClick={() =>
                                    handleDelete(
                                      role.id,
                                      role.name,
                                      role.isSystem
                                    )
                                  }
                                >
                                  <Trash2 className="w-4 h-4 mr-2" /> Delete
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {showForm && (
        <RoleFormDialog
          open={showForm}
          onClose={() => setShowForm(false)}
          initial={null}
        />
      )}
      {editRole && (
        <RoleFormDialog
          open={!!editRole}
          onClose={() => setEditRole(null)}
          initial={editRole}
        />
      )}
      {showAssign && (
        <AssignRoleDialog
          open={showAssign}
          onClose={() => setShowAssign(false)}
        />
      )}
    </CRMLayout>
  );
}
