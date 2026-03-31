import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Video, ExternalLink } from "lucide-react";

const statusColors: Record<string, string> = {
  scheduled: "bg-green-100 text-green-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function CustomerMeetings() {
  const { data: meetings, isLoading } = trpc.meetings.list.useQuery({
    status: "scheduled",
  });
  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Meetings</h1>
          <p className="text-muted-foreground text-sm mt-1">
            View your scheduled meetings
          </p>
        </div>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Upcoming Meetings
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center h-32 items-center">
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
                        Status
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Join
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(meetings as any[])?.map((item: any) => (
                      <tr key={item.meeting.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium text-foreground flex items-center gap-2">
                          <Video size={14} className="text-muted-foreground" />
                          {item.meeting.title}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs bg-muted px-2 py-0.5 rounded capitalize">
                            {item.meeting.meetingType}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {item.meeting.scheduledAt
                            ? new Date(
                                item.meeting.scheduledAt
                              ).toLocaleString()
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {item.meeting.duration} min
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[item.meeting.status]}`}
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
                            >
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs"
                              >
                                <ExternalLink size={12} className="mr-1" />
                                Join
                              </Button>
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                    {(!meetings || (meetings as any[]).length === 0) && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No meetings scheduled
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </CRMLayout>
  );
}
