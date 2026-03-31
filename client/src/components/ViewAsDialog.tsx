import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useImpersonation } from "@/contexts/ImpersonationContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Eye, Globe, User, Users } from "lucide-react";
import { toast } from "sonner";

interface ViewAsDialogProps {
  open: boolean;
  onClose: () => void;
}

function DataScopeIcon({ scope }: { scope: string }) {
  if (scope === "global")
    return <Globe className="w-3.5 h-3.5 text-green-500" />;
  if (scope === "team") return <Users className="w-3.5 h-3.5 text-green-600" />;
  return <User className="w-3.5 h-3.5 text-gray-400" />;
}

export default function ViewAsDialog({ open, onClose }: ViewAsDialogProps) {
  const { startImpersonation, isImpersonating, endImpersonation } =
    useImpersonation();
  const { data: roles = [] } = trpc.customRoles.list.useQuery();
  const { data: usersWithRoles = [] } =
    trpc.customRoles.listUsersWithRoles.useQuery();
  const [loading, setLoading] = useState(false);

  const handleViewAsRole = async (slug: string) => {
    setLoading(true);
    try {
      await startImpersonation({ targetRole: slug });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleViewAsUser = async (userId: number) => {
    setLoading(true);
    try {
      await startImpersonation({ targetUserId: userId });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-amber-500" />
            View As / Switch Role
          </DialogTitle>
        </DialogHeader>

        {isImpersonating && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg p-3 flex items-center justify-between">
            <p className="text-sm text-amber-700 dark:text-amber-300">
              You are currently in view mode.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="border-amber-400 text-amber-700 hover:bg-amber-100"
              onClick={async () => {
                await endImpersonation();
                onClose();
              }}
            >
              Exit View Mode
            </Button>
          </div>
        )}

        <p className="text-sm text-gray-500">
          Preview the system exactly as another role or user would see it. Your
          admin session is preserved — this is read-only preview mode.
        </p>

        <Tabs defaultValue="role">
          <TabsList className="w-full">
            <TabsTrigger value="role" className="flex-1">
              View as Role
            </TabsTrigger>
            <TabsTrigger value="user" className="flex-1">
              View as User
            </TabsTrigger>
          </TabsList>

          <TabsContent value="role" className="space-y-2 mt-3">
            {roles.map(role => {
              let parsedScope = role.dataScope;
              return (
                <button
                  key={role.id}
                  onClick={() => handleViewAsRole(role.slug)}
                  disabled={loading}
                  className="w-full flex items-center gap-3 p-3 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left disabled:opacity-50"
                >
                  <div className="p-2 rounded-full bg-gray-100 dark:bg-gray-700">
                    <DataScopeIcon scope={parsedScope} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{role.name}</div>
                    {role.description && (
                      <div className="text-xs text-gray-400 truncate">
                        {role.description}
                      </div>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      parsedScope === "global"
                        ? "text-green-600 border-green-300"
                        : parsedScope === "team"
                          ? "text-green-600 border-green-300"
                          : "text-gray-500"
                    }
                  >
                    {parsedScope}
                  </Badge>
                </button>
              );
            })}
            {roles.length === 0 && (
              <p className="text-center text-sm text-gray-400 py-4">
                No custom roles defined yet
              </p>
            )}
          </TabsContent>

          <TabsContent value="user" className="space-y-2 mt-3">
            {usersWithRoles.map(u => (
              <button
                key={u.id}
                onClick={() => handleViewAsUser(u.id)}
                disabled={loading}
                className="w-full flex items-center gap-3 p-3 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left disabled:opacity-50"
              >
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={u.avatarUrl ?? undefined} />
                  <AvatarFallback>{u.name?.[0] ?? "?"}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">{u.name}</div>
                  <div className="text-xs text-gray-400 truncate">
                    {u.email}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant="outline" className="capitalize text-xs">
                    {u.role}
                  </Badge>
                  {u.customRole && (
                    <Badge variant="secondary" className="text-xs">
                      {u.customRole.customRoleName}
                    </Badge>
                  )}
                </div>
              </button>
            ))}
            {usersWithRoles.length === 0 && (
              <p className="text-center text-sm text-gray-400 py-4">
                No users found
              </p>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
