import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Users,
  Target,
  DollarSign,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import CalendarPreview from "@/components/CalendarPreview";

function StatCard({
  title,
  value,
  sub,
  icon,
  color,
}: {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
            {sub && (
              <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
            )}
          </div>
          <div className={`p-2.5 rounded-lg ${color}`}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = trpc.dashboard.adminStats.useQuery();
  const { data: recentLeads, isLoading: leadsLoading } =
    trpc.dashboard.recentLeads.useQuery();
  const { data: recentActivity, isLoading: activityLoading } =
    trpc.dashboard.recentActivity.useQuery();

  const formatCurrency = (val: any) =>
    `$${Number(val ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <CRMLayout>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground px-6 py-8 border-b border-primary/20">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Admin Dashboard</h1>
              <p className="text-primary-foreground/80 text-sm mt-2">
                Overview of your CRM activity and business metrics
              </p>
            </div>
            <div className="hidden sm:block">
              <Badge variant="secondary" className="text-lg px-4 py-2">
                ClassBoxes CRM
              </Badge>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center h-40">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                  title="Total Leads"
                  value={stats?.leadsStats?.total ?? 0}
                  sub={`${stats?.leadsStats?.open ?? 0} open · ${stats?.leadsStats?.won ?? 0} won`}
                  icon={<Target size={20} className="text-green-600" />}
                  color="bg-green-50"
                />
                <StatCard
                  title="Pipeline Value"
                  value={formatCurrency(stats?.leadsStats?.totalValue)}
                  sub="Open leads value"
                  icon={<TrendingUp size={20} className="text-indigo-600" />}
                  color="bg-indigo-50"
                />
                <StatCard
                  title="Customers"
                  value={stats?.customerStats?.total ?? 0}
                  sub={`${stats?.customerStats?.active ?? 0} active`}
                  icon={<Users size={20} className="text-green-600" />}
                  color="bg-green-50"
                />
                <StatCard
                  title="Revenue"
                  value={formatCurrency(stats?.revenueStats?.totalRevenue)}
                  sub={`${stats?.revenueStats?.paidInvoices ?? 0} paid invoices`}
                  icon={<DollarSign size={20} className="text-emerald-600" />}
                  color="bg-emerald-50"
                />
              </div>

              {/* Secondary Stats + Calendar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-2">
                      Leads Breakdown
                    </div>
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-border">
                        <tr>
                          <td className="py-1.5 text-muted-foreground">Open</td>
                          <td className="py-1.5 text-right font-medium">
                            {stats?.leadsStats?.open ?? 0}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-muted-foreground">Won</td>
                          <td className="py-1.5 text-right font-medium text-green-600">
                            {stats?.leadsStats?.won ?? 0}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-muted-foreground">Lost</td>
                          <td className="py-1.5 text-right font-medium text-red-500">
                            {stats?.leadsStats?.lost ?? 0}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-2">
                      Customer Stats
                    </div>
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-border">
                        <tr>
                          <td className="py-1.5 text-muted-foreground">
                            Total
                          </td>
                          <td className="py-1.5 text-right font-medium">
                            {stats?.customerStats?.total ?? 0}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-muted-foreground">
                            Active
                          </td>
                          <td className="py-1.5 text-right font-medium text-green-600">
                            {stats?.customerStats?.active ?? 0}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-muted-foreground">
                            Total Revenue
                          </td>
                          <td className="py-1.5 text-right font-medium">
                            {formatCurrency(stats?.customerStats?.totalRevenue)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-2">
                      Revenue Insights
                    </div>
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-border">
                        <tr>
                          <td className="py-1.5 text-muted-foreground">
                            Collected
                          </td>
                          <td className="py-1.5 text-right font-medium text-green-600">
                            {formatCurrency(stats?.revenueStats?.totalRevenue)}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-muted-foreground">
                            Pending
                          </td>
                          <td className="py-1.5 text-right font-medium text-amber-600">
                            {formatCurrency(
                              stats?.revenueStats?.pendingRevenue
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-muted-foreground">
                            Overdue
                          </td>
                          <td className="py-1.5 text-right font-medium text-red-500">
                            {stats?.revenueStats?.overdueCount ?? 0} invoices
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
                <CalendarPreview />
              </div>
            </>
          )}

          {/* Recent Leads Table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Recent Open Leads
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {leadsLoading ? (
                <div className="flex items-center justify-center h-24">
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
                          Company
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Stage
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Value
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Priority
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Assigned To
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(recentLeads as any[])?.slice(0, 10).map((item: any) => (
                        <tr
                          key={item.lead.id}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3 font-medium text-foreground">
                            {item.lead.name}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.lead.company ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            {item.stage ? (
                              <span
                                className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full"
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
                          <td className="px-4 py-3 text-foreground">
                            {item.lead.value
                              ? formatCurrency(item.lead.value)
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                item.lead.priority === "high"
                                  ? "destructive"
                                  : item.lead.priority === "medium"
                                    ? "secondary"
                                    : "outline"
                              }
                              className="text-xs"
                            >
                              {item.lead.priority}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.assignedTo?.name ?? "Unassigned"}
                          </td>
                        </tr>
                      ))}
                      {(!recentLeads ||
                        (recentLeads as any[]).length === 0) && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No leads found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {activityLoading ? (
                <div className="flex items-center justify-center h-24">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          User
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Action
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Description
                        </th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Time
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(recentActivity as any[])?.map((item: any) => (
                        <tr
                          key={item.log.id}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3 font-medium text-foreground">
                            {item.user?.name ?? "System"}
                          </td>
                          <td className="px-4 py-3">
                            <code className="text-xs bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                              {item.log.action}
                            </code>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.log.description}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {new Date(item.log.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                      {(!recentActivity ||
                        (recentActivity as any[]).length === 0) && (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No activity yet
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
