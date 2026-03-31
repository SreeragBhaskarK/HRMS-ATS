import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  FileText,
  CreditCard,
  Calendar,
  DollarSign,
} from "lucide-react";
import { useLocation } from "wouter";

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { data: invoices, isLoading: invLoading } =
    trpc.invoices.myInvoices.useQuery();
  const { data: meetings, isLoading: meetLoading } =
    trpc.meetings.list.useQuery({ status: "scheduled" });

  const totalDue =
    (invoices as any[])
      ?.filter((i: any) => i.status !== "paid" && i.status !== "cancelled")
      .reduce((s: number, i: any) => s + Number(i.total ?? 0), 0) ?? 0;
  const totalPaid =
    (invoices as any[])
      ?.filter((i: any) => i.status === "paid")
      .reduce((s: number, i: any) => s + Number(i.total ?? 0), 0) ?? 0;
  const upcomingMeetings = (meetings as any[])?.slice(0, 5) ?? [];

  const formatCurrency = (val: number) =>
    `$${val.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  const statusColors: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    sent: "bg-green-100 text-green-700",
    paid: "bg-green-100 text-green-700",
    overdue: "bg-red-100 text-red-700",
    cancelled: "bg-gray-100 text-gray-500",
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Welcome, {user?.name}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Your customer portal
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => navigate("/customer/invoices")}
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-green-50 rounded-lg">
                <FileText size={20} className="text-green-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">
                  Total Invoices
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {(invoices as any[])?.length ?? 0}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => navigate("/customer/payments")}
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-green-50 rounded-lg">
                <DollarSign size={20} className="text-green-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Total Paid</div>
                <div className="text-2xl font-bold text-foreground">
                  {formatCurrency(totalPaid)}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => navigate("/customer/invoices")}
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-amber-50 rounded-lg">
                <CreditCard size={20} className="text-amber-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Amount Due</div>
                <div className="text-2xl font-bold text-foreground">
                  {formatCurrency(totalDue)}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => navigate("/customer/meetings")}
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 bg-purple-50 rounded-lg">
                <Calendar size={20} className="text-purple-600" />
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
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Recent Invoices
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {invLoading ? (
                <div className="flex justify-center h-24 items-center">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Invoice #
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Amount
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(invoices as any[])?.slice(0, 6).map((inv: any) => (
                        <tr key={inv.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                            {inv.invoiceNumber}
                          </td>
                          <td className="px-4 py-3 font-medium text-foreground">
                            {formatCurrency(Number(inv.total))}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[inv.status]}`}
                            >
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {(!invoices || (invoices as any[]).length === 0) && (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No invoices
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
              {meetLoading ? (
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
