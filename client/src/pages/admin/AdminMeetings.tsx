import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Edit, Trash2, Video, ExternalLink } from "lucide-react";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  scheduled: "bg-green-100 text-green-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const emptyForm = {
  title: "",
  description: "",
  scheduledAt: "",
  duration: "60",
  meetingType: "zoom" as any,
  zoomMeetingId: "",
  zoomJoinUrl: "",
  hostId: "",
  attendeeIds: [] as string[],
};

export default function AdminMeetings() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [showDialog, setShowDialog] = useState(false);
  const [editMeeting, setEditMeeting] = useState<any>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const {
    data: meetings,
    isLoading,
    refetch,
  } = trpc.meetings.list.useQuery({
    status: statusFilter === "all" ? undefined : statusFilter,
  });
  const { data: users } = trpc.users.list.useQuery({});
  const createMutation = trpc.meetings.create.useMutation({
    onSuccess: () => {
      toast.success("Meeting created");
      refetch();
      closeDialog();
    },
  });
  const updateMutation = trpc.meetings.update.useMutation({
    onSuccess: () => {
      toast.success("Meeting updated");
      refetch();
      closeDialog();
    },
  });
  const deleteMutation = trpc.meetings.delete.useMutation({
    onSuccess: () => {
      toast.success("Meeting cancelled");
      refetch();
    },
  });

  const closeDialog = () => {
    setShowDialog(false);
    setEditMeeting(null);
    setForm({ ...emptyForm });
  };
  const openEdit = (m: any) => {
    setEditMeeting(m);
    setForm({
      title: m.title,
      description: m.description ?? "",
      scheduledAt: m.scheduledAt
        ? new Date(m.scheduledAt).toISOString().slice(0, 16)
        : "",
      duration: m.duration?.toString() ?? "60",
      meetingType: m.meetingType ?? "zoom",
      zoomMeetingId: m.zoomMeetingId ?? "",
      zoomJoinUrl: m.zoomJoinUrl ?? "",
      hostId: m.hostId?.toString() ?? "",
      attendeeIds: [],
    });
    setShowDialog(true);
  };

  const handleSubmit = () => {
    if (!form.title.trim() || !form.scheduledAt) {
      toast.error("Title and date are required");
      return;
    }
    const payload: any = {
      ...form,
      duration: Number(form.duration),
      hostId: form.hostId ? Number(form.hostId) : undefined,
      scheduledAt: new Date(form.scheduledAt),
    };
    if (editMeeting) updateMutation.mutate({ id: editMeeting.id, ...payload });
    else createMutation.mutate(payload);
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Meetings</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Schedule and manage all meetings
            </p>
          </div>
          <Button onClick={() => setShowDialog(true)} size="sm">
            <Plus size={14} className="mr-1.5" />
            Schedule Meeting
          </Button>
        </div>

        <Card>
          <CardContent className="p-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Meetings ({(meetings as any[])?.length ?? 0})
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
                        Type
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Scheduled
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Duration
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Host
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
                    {(meetings as any[])?.map((item: any) => {
                      const m = item.meeting;
                      return (
                        <tr
                          key={m.id}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Video
                                size={14}
                                className="text-muted-foreground flex-shrink-0"
                              />
                              <span className="font-medium text-foreground">
                                {m.title}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-xs bg-muted px-2 py-0.5 rounded font-medium text-muted-foreground capitalize">
                              {m.meetingType}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {m.scheduledAt
                              ? new Date(m.scheduledAt).toLocaleString()
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {m.duration} min
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.host?.name ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[m.status]}`}
                            >
                              {m.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {m.zoomJoinUrl && (
                                <a
                                  href={m.zoomJoinUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 px-2 text-green-600"
                                  >
                                    <ExternalLink size={13} />
                                  </Button>
                                </a>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2"
                                onClick={() => openEdit(m)}
                              >
                                <Edit size={13} />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-red-500 hover:text-red-600 hover:bg-red-50"
                                onClick={() =>
                                  deleteMutation.mutate({ id: m.id })
                                }
                              >
                                <Trash2 size={13} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {(!meetings || (meetings as any[]).length === 0) && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No meetings found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={showDialog} onOpenChange={closeDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editMeeting ? "Edit Meeting" : "Schedule Meeting"}
              </DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3 py-2">
              <div className="col-span-2 space-y-1.5">
                <Label>Title *</Label>
                <Input
                  value={form.title}
                  onChange={e =>
                    setForm(f => ({ ...f, title: e.target.value }))
                  }
                />
              </div>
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
              <div className="space-y-1.5">
                <Label>Meeting Type</Label>
                <Select
                  value={form.meetingType}
                  onValueChange={v =>
                    setForm(f => ({ ...f, meetingType: v as any }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="zoom">Zoom</SelectItem>
                    <SelectItem value="google_meet">Google Meet</SelectItem>
                    <SelectItem value="phone">Phone</SelectItem>
                    <SelectItem value="in_person">In Person</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Host</Label>
                <Select
                  value={form.hostId}
                  onValueChange={v => setForm(f => ({ ...f, hostId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select host" />
                  </SelectTrigger>
                  <SelectContent>
                    {(users as any[])
                      ?.filter(u =>
                        ["admin", "staff", "trainer"].includes(u.role)
                      )
                      .map((u: any) => (
                        <SelectItem key={u.id} value={u.id.toString()}>
                          {u.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Zoom Join URL</Label>
                <Input
                  placeholder="https://zoom.us/j/..."
                  value={form.zoomJoinUrl}
                  onChange={e =>
                    setForm(f => ({ ...f, zoomJoinUrl: e.target.value }))
                  }
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  onChange={e =>
                    setForm(f => ({ ...f, description: e.target.value }))
                  }
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                {editMeeting ? "Save Changes" : "Schedule"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
