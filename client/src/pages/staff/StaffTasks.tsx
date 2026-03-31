import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Loader2,
  Plus,
  ClipboardList,
  CheckCircle2,
  Circle,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

const statusIcons: Record<string, any> = {
  pending: Circle,
  in_progress: Clock,
  completed: CheckCircle2,
  cancelled: Circle,
};
const statusColors: Record<string, string> = {
  pending: "text-amber-500",
  in_progress: "text-green-600",
  completed: "text-green-500",
  cancelled: "text-gray-400",
};
const priorityColors: Record<string, string> = {
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-green-100 text-green-700",
};

export default function StaffTasks() {
  const { user } = useAuth();
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium" as any,
    dueDate: "",
  });

  const { data, isLoading, refetch } = trpc.tasks.myTasks.useQuery();
  const createMutation = trpc.tasks.create.useMutation({
    onSuccess: () => {
      toast.success("Task created");
      refetch();
      setShowDialog(false);
      setForm({ title: "", description: "", priority: "medium", dueDate: "" });
    },
    onError: e => toast.error(e.message),
  });
  const updateMutation = trpc.tasks.update.useMutation({
    onSuccess: () => {
      toast.success("Updated");
      refetch();
    },
    onError: e => toast.error(e.message),
  });

  const items = (data as any[]) ?? [];
  const pending = items.filter((t: any) => t.task.status === "pending").length;
  const inProgress = items.filter(
    (t: any) => t.task.status === "in_progress"
  ).length;
  const completed = items.filter(
    (t: any) => t.task.status === "completed"
  ).length;

  const toggleStatus = (task: any) => {
    const next =
      task.status === "pending"
        ? "in_progress"
        : task.status === "in_progress"
          ? "completed"
          : "pending";
    updateMutation.mutate({ id: task.id, status: next });
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Tasks</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {items.length} total tasks
            </p>
          </div>
          <Button size="sm" onClick={() => setShowDialog(true)}>
            <Plus size={14} className="mr-1.5" />
            New Task
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Pending", count: pending, color: "text-amber-600" },
            {
              label: "In Progress",
              count: inProgress,
              color: "text-green-600",
            },
            { label: "Completed", count: completed, color: "text-green-600" },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-4 text-center">
                <div className={`text-2xl font-bold ${s.color}`}>{s.count}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {s.label}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <ClipboardList size={16} />
              All Tasks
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
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide w-8"></th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Title
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Priority
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Due Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((item: any) => {
                      const Icon = statusIcons[item.task.status] ?? Circle;
                      return (
                        <tr
                          key={item.task.id}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <button onClick={() => toggleStatus(item.task)}>
                              <Icon
                                size={18}
                                className={statusColors[item.task.status]}
                              />
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <div
                              className={`font-medium ${item.task.status === "completed" ? "line-through text-muted-foreground" : "text-foreground"}`}
                            >
                              {item.task.title}
                            </div>
                            {item.task.description && (
                              <div className="text-xs text-muted-foreground mt-0.5 truncate max-w-xs">
                                {item.task.description}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded-full ${priorityColors[item.task.priority]}`}
                            >
                              {item.task.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3 capitalize text-muted-foreground text-xs">
                            {item.task.status.replace("_", " ")}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {item.task.dueDate
                              ? new Date(item.task.dueDate).toLocaleDateString()
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                    {items.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No tasks yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>New Task</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label>Title *</Label>
                <Input
                  value={form.title}
                  onChange={e =>
                    setForm(f => ({ ...f, title: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  onChange={e =>
                    setForm(f => ({ ...f, description: e.target.value }))
                  }
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Select
                    value={form.priority}
                    onValueChange={v =>
                      setForm(f => ({ ...f, priority: v as any }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    value={form.dueDate}
                    onChange={e =>
                      setForm(f => ({ ...f, dueDate: e.target.value }))
                    }
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!form.title.trim()) {
                    toast.error("Title required");
                    return;
                  }
                  createMutation.mutate({
                    title: form.title,
                    description: form.description || undefined,
                    priority: form.priority,
                    assignedToId: user?.id,
                    dueDate: form.dueDate ? new Date(form.dueDate) : undefined,
                  });
                }}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
