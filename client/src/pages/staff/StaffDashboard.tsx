import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Target, Users, Calendar, ClipboardList } from "lucide-react";

export default function StaffDashboard() {
  const { user } = useAuth();
  const { data: leads, isLoading: leadsLoading } = trpc.leads.list.useQuery({
    assignedToId: user?.id,
  });
  const { data: meetings, isLoading: meetingsLoading } =
    trpc.meetings.list.useQuery({ status: "scheduled" });

  const openLeads =
    (leads as any[])?.filter((l: any) => l.lead.status === "open") ?? [];
  const upcomingMeetings = (meetings as any[])?.slice(0, 5) ?? [];

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Welcome, {user?.name}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Your staff dashboard
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-green-50 rounded-lg">
                <Target size={20} className="text-green-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">
                  My Open Leads
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {openLeads.length}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-green-50 rounded-lg">
                <Calendar size={20} className="text-green-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">
                  Upcoming Meetings
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {upcomingMeetings.length}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-purple-50 rounded-lg">
                <ClipboardList size={20} className="text-purple-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">
                  Total Assigned
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {(leads as any[])?.length ?? 0}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                My Leads
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {leadsLoading ? (
                <div className="flex justify-center h-24 items-center">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Name
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Stage
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Priority
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {openLeads.slice(0, 8).map((item: any) => (
                        <tr key={item.lead.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3 font-medium text-foreground">
                            {item.lead.name}
                          </td>
                          <td className="px-4 py-3">
                            {item.stage ? (
                              <span
                                className="text-xs px-2 py-0.5 rounded-full font-medium"
                                style={{
                                  backgroundColor: `${item.stage.color}20`,
                                  color: item.stage.color,
                                }}
                              >
                                {item.stage.name}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                item.lead.priority === "high"
                                  ? "destructive"
                                  : "secondary"
                              }
                              className="text-xs"
                            >
                              {item.lead.priority}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                      {openLeads.length === 0 && (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No leads assigned
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Upcoming Meetings
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {meetingsLoading ? (
                <div className="flex justify-center h-24 items-center">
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
                          Date
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Type
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {upcomingMeetings.map((item: any) => (
                        <tr key={item.meeting.id} className="hover:bg-muted/30">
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
                          <td className="px-4 py-3">
                            <span className="text-xs bg-muted px-2 py-0.5 rounded capitalize">
                              {item.meeting.meetingType}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {upcomingMeetings.length === 0 && (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No upcoming meetings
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
      </div>
    </CRMLayout>
  );
}
