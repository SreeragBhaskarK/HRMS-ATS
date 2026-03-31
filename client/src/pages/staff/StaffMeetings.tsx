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
import { Loader2, Plus, Calendar, Video, ExternalLink } from "lucide-react";
import { toast } from "sonner";

const typeColors: Record<string, string> = {
  zoom: "bg-green-100 text-green-700",
  google_meet: "bg-green-100 text-green-700",
  in_person: "bg-purple-100 text-purple-700",
  phone: "bg-amber-100 text-amber-700",
};
const statusColors: Record<string, string> = {
  scheduled: "bg-green-50 text-green-600",
  in_progress: "bg-amber-50 text-amber-600",
  completed: "bg-green-50 text-green-600",
  cancelled: "bg-red-50 text-red-600",
};

export default function StaffMeetings() {
  const { user } = useAuth();
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    scheduledAt: "",
    duration: "60",
    meetingType: "zoom" as any,
    notes: "",
  });

  const { data, isLoading, refetch } = trpc.meetings.myMeetings.useQuery();
  const createMutation = trpc.meetings.create.useMutation({
    onSuccess: () => {
      toast.success("Meeting created");
      refetch();
      setShowDialog(false);
      setForm({
        title: "",
        description: "",
        scheduledAt: "",
        duration: "60",
        meetingType: "zoom",
        notes: "",
      });
    },
    onError: e => toast.error(e.message),
  });

  const items = (data as any[]) ?? [];

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Meetings</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {items.length} meetings
            </p>
          </div>
          <Button size="sm" onClick={() => setShowDialog(true)}>
            <Plus size={14} className="mr-1.5" />
            Schedule Meeting
          </Button>
        </div>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Calendar size={16} />
              Meetings ({items.length})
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
                        Date & Time
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Duration
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Type
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Join
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((item: any) => (
                      <tr
                        key={item.meeting.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-foreground">
                          {item.meeting.title}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {item.meeting.scheduledAt
                            ? new Date(
                                item.meeting.scheduledAt
                              ).toLocaleString()
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {item.meeting.duration
                            ? `${item.meeting.duration}m`
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[item.meeting.meetingType] ?? ""}`}
                          >
                            {item.meeting.meetingType?.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[item.meeting.status] ?? ""}`}
                          >
                            {item.meeting.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {item.meeting.zoomJoinUrl ? (
                            <a
                              href={item.meeting.zoomJoinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline flex items-center gap-1 text-xs"
                            >
                              <Video size={12} />
                              Join
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            "—"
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
                          No meetings yet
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
              <DialogTitle>Schedule Meeting</DialogTitle>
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
                <Label>Type</Label>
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
                    <SelectItem value="in_person">In Person</SelectItem>
                    <SelectItem value="phone">Phone</SelectItem>
                  </SelectContent>
                </Select>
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
                  if (!form.title.trim() || !form.scheduledAt) {
                    toast.error("Title and date required");
                    return;
                  }
                  createMutation.mutate({
                    title: form.title,
                    description: form.description || undefined,
                    scheduledAt: new Date(form.scheduledAt),
                    duration: Number(form.duration),
                    meetingType: form.meetingType,
                    notes: form.notes || undefined,
                  });
                }}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                Schedule
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
