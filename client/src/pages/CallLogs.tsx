import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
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
  Phone,
  Plus,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
} from "lucide-react";
import { toast } from "sonner";

const directionIcons: Record<string, any> = {
  inbound: PhoneIncoming,
  outbound: PhoneOutgoing,
  missed: PhoneMissed,
};
const directionColors: Record<string, string> = {
  inbound: "text-green-600",
  outbound: "text-green-600",
  missed: "text-red-500",
};
const statusColors: Record<string, string> = {
  completed: "bg-green-100 text-green-700",
  missed: "bg-red-100 text-red-700",
  voicemail: "bg-amber-100 text-amber-700",
  busy: "bg-gray-100 text-gray-700",
};

const emptyForm = {
  phoneNumber: "",
  direction: "outbound" as any,
  duration: "",
  status: "completed" as any,
  notes: "",
  leadId: "",
  customerId: "",
};

export default function CallLogs() {
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });

  const { data: calls, isLoading, refetch } = trpc.callLogs.list.useQuery({});
  const createMutation = trpc.callLogs.create.useMutation({
    onSuccess: () => {
      toast.success("Call log added");
      refetch();
      setShowDialog(false);
      setForm({ ...emptyForm });
    },
    onError: e => toast.error(e.message),
  });

  const handleSubmit = () => {
    if (!form.phoneNumber.trim()) {
      toast.error("Phone number is required");
      return;
    }
    createMutation.mutate({
      phoneNumber: form.phoneNumber,
      direction: form.direction,
      duration: form.duration ? Number(form.duration) : undefined,
      status: form.status,
      notes: form.notes || undefined,
      leadId: form.leadId ? Number(form.leadId) : undefined,
      customerId: form.customerId ? Number(form.customerId) : undefined,
    });
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Call Logs</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Track all phone calls and Zoom Phone activity
            </p>
          </div>
          <Button size="sm" onClick={() => setShowDialog(true)}>
            <Plus size={14} className="mr-1.5" />
            Log Call
          </Button>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Call History ({(calls as any[])?.length ?? 0})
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
                        Direction
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Phone
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Duration
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Agent
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Notes
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(calls as any[])?.map((item: any) => {
                      const Icon = directionIcons[item.call.direction] ?? Phone;
                      return (
                        <tr
                          key={item.call.id}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Icon
                                size={15}
                                className={directionColors[item.call.direction]}
                              />
                              <span className="text-xs capitalize text-muted-foreground">
                                {item.call.direction}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-sm text-foreground">
                            {item.call.phoneNumber}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.call.duration
                              ? `${Math.floor(item.call.duration / 60)}m ${item.call.duration % 60}s`
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[item.call.status]}`}
                            >
                              {item.call.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.agent?.name ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">
                            {item.call.notes || "—"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {new Date(item.call.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                    {(!calls || (calls as any[]).length === 0) && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No call logs yet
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
              <DialogTitle>Log a Call</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label>Phone Number *</Label>
                <Input
                  placeholder="+1 (555) 000-0000"
                  value={form.phoneNumber}
                  onChange={e =>
                    setForm(f => ({ ...f, phoneNumber: e.target.value }))
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Direction</Label>
                  <Select
                    value={form.direction}
                    onValueChange={v =>
                      setForm(f => ({ ...f, direction: v as any }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inbound">Inbound</SelectItem>
                      <SelectItem value="outbound">Outbound</SelectItem>
                      <SelectItem value="missed">Missed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select
                    value={form.status}
                    onValueChange={v =>
                      setForm(f => ({ ...f, status: v as any }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="missed">Missed</SelectItem>
                      <SelectItem value="voicemail">Voicemail</SelectItem>
                      <SelectItem value="busy">Busy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Duration (seconds)</Label>
                <Input
                  type="number"
                  placeholder="120"
                  value={form.duration}
                  onChange={e =>
                    setForm(f => ({ ...f, duration: e.target.value }))
                  }
                />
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
                onClick={handleSubmit}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                Log Call
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
