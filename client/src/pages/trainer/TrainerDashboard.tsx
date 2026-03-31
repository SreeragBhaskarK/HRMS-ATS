import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Users, Calendar, BookOpen } from "lucide-react";

export default function TrainerDashboard() {
  const { user } = useAuth();
  const { data: customers, isLoading: custLoading } =
    trpc.customers.list.useQuery({ assignedTrainerId: user?.id });
  const { data: sessions, isLoading: sessLoading } =
    trpc.trainingSessions.mySessions.useQuery();
  const { data: meetings, isLoading: meetLoading } =
    trpc.meetings.myMeetings.useQuery();

  const custItems = (customers as any[]) ?? [];
  const sessItems = (sessions as any[]) ?? [];
  const meetItems = (meetings as any[]) ?? [];
  const upcoming = sessItems.filter(
    (s: any) => s.session.status === "scheduled"
  );

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Trainer Dashboard
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Welcome back, {user?.name}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-green-50 rounded-lg">
                <Users size={20} className="text-green-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">
                  My Customers
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {custItems.length}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-green-50 rounded-lg">
                <BookOpen size={20} className="text-green-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">
                  Upcoming Sessions
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {upcoming.length}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-purple-50 rounded-lg">
                <Calendar size={20} className="text-purple-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Meetings</div>
                <div className="text-2xl font-bold text-foreground">
                  {meetItems.length}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                My Customers
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {custLoading ? (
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
                          Email
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {custItems.slice(0, 8).map((item: any) => (
                        <tr
                          key={item.customer.id}
                          className="hover:bg-muted/30"
                        >
                          <td className="px-4 py-3 font-medium text-foreground">
                            {item.customer.name}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {item.customer.email ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full ${item.customer.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}
                            >
                              {item.customer.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {custItems.length === 0 && (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No customers assigned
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
                Upcoming Sessions
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {sessLoading ? (
                <div className="flex justify-center h-24 items-center">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Session
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Date
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {upcoming.slice(0, 8).map((item: any) => (
                        <tr key={item.session.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3 font-medium text-foreground">
                            {item.session.title}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {new Date(
                              item.session.scheduledAt
                            ).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-600">
                              {item.session.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {upcoming.length === 0 && (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No upcoming sessions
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
