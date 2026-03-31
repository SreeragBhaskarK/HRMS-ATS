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
import { Loader2, Plus, BookOpen } from "lucide-react";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  scheduled: "bg-green-50 text-green-600",
  completed: "bg-green-50 text-green-600",
  cancelled: "bg-red-50 text-red-600",
};

export default function TrainerSessions() {
  const { user } = useAuth();
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    customerId: "",
    scheduledAt: "",
    duration: "60",
    notes: "",
  });

  const { data, isLoading, refetch } =
    trpc.trainingSessions.mySessions.useQuery();
  const { data: customers } = trpc.customers.list.useQuery({
    assignedTrainerId: user?.id,
  });
  const createMutation = trpc.trainingSessions.create.useMutation({
    onSuccess: () => {
      toast.success("Session created");
      refetch();
      setShowDialog(false);
      setForm({
        title: "",
        description: "",
        customerId: "",
        scheduledAt: "",
        duration: "60",
        notes: "",
      });
    },
    onError: e => toast.error(e.message),
  });
  const updateMutation = trpc.trainingSessions.update.useMutation({
    onSuccess: () => {
      toast.success("Updated");
      refetch();
    },
    onError: e => toast.error(e.message),
  });

  const items = (data as any[]) ?? [];
  const custItems = (customers as any[]) ?? [];

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Training Sessions
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {items.length} sessions
            </p>
          </div>
          <Button size="sm" onClick={() => setShowDialog(true)}>
            <Plus size={14} className="mr-1.5" />
            New Session
          </Button>
        </div>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <BookOpen size={16} />
              Sessions ({items.length})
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
                        Title
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Customer
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Scheduled
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Duration
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((item: any) => (
                      <tr
                        key={item.session.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-foreground">
                          {item.session.title}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {item.customer?.name ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {new Date(item.session.scheduledAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {item.session.duration
                            ? `${item.session.duration}m`
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[item.session.status] ?? ""}`}
                          >
                            {item.session.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {item.session.status === "scheduled" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={() =>
                                updateMutation.mutate({
                                  id: item.session.id,
                                  status: "completed",
                                })
                              }
                            >
                              Complete
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {items.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No sessions yet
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
              <DialogTitle>New Training Session</DialogTitle>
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
                <Label>Customer *</Label>
                <Select
                  value={form.customerId}
                  onValueChange={v => setForm(f => ({ ...f, customerId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {custItems.map((c: any) => (
                      <SelectItem
                        key={c.customer.id}
                        value={String(c.customer.id)}
                      >
                        {c.customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Date & Time *</Label>
                  <Input
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={e =>
                      setForm(f => ({ ...f, scheduledAt: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Duration (min)</Label>
                  <Input
                    type="number"
                    value={form.duration}
                    onChange={e =>
                      setForm(f => ({ ...f, duration: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Textarea
                  value={form.notes}
                  onChange={e =>
                    setForm(f => ({ ...f, notes: e.target.value }))
                  }
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (
                    !form.title.trim() ||
                    !form.customerId ||
                    !form.scheduledAt
                  ) {
                    toast.error("Title, customer and date required");
                    return;
                  }
                  createMutation.mutate({
                    title: form.title,
                    customerId: Number(form.customerId),
                    scheduledAt: new Date(form.scheduledAt),
                    duration: Number(form.duration),
                    notes: form.notes || undefined,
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
