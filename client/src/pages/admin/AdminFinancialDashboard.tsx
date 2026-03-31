import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export default function AdminFinancialDashboard() {
  const { data: stats, isLoading } = trpc.reports.financialDashboard.useQuery();
  const { data: forecast, isLoading: forecastLoading } =
    trpc.reports.revenueForecast.useQuery();

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <h1 className="text-2xl font-bold">Financial Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-28 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = [
    {
      label: "MTD Revenue",
      value: formatCurrency(stats?.mtdRevenue ?? 0),
      description: "Collected this month",
      color: "text-green-600",
    },
    {
      label: "Active Subscriptions",
      value: stats?.activeSubscriptions ?? 0,
      description: "Currently active plans",
      color: "text-green-600",
    },
    {
      label: "Overdue Amount",
      value: formatCurrency(stats?.overdueAmount ?? 0),
      description: `${stats?.overdueCount ?? 0} overdue invoice(s)`,
      color: "text-red-600",
    },
    {
      label: "3-Month Forecast",
      value: formatCurrency(stats?.forecast3m ?? 0),
      description: "Projected subscription revenue",
      color: "text-purple-600",
    },
    {
      label: "Lead Conversion Rate",
      value: `${stats?.conversionRate ?? 0}%`,
      description: "Leads converted to Won",
      color: "text-orange-600",
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Financial Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Real-time financial overview and key metrics
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/reports/revenue">Monthly Revenue</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/admin/subscriptions">Subscriptions</Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {kpi.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${kpi.color}`}>
                {kpi.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {kpi.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue Forecast Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">3-Month Revenue Forecast</CardTitle>
        </CardHeader>
        <CardContent>
          {forecastLoading ? (
            <div className="h-24 bg-muted animate-pulse rounded" />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 font-medium text-muted-foreground">
                    Month
                  </th>
                  <th className="text-right py-2 font-medium text-muted-foreground">
                    Active Subscriptions
                  </th>
                  <th className="text-right py-2 font-medium text-muted-foreground">
                    Forecasted Revenue
                  </th>
                </tr>
              </thead>
              <tbody>
                {(forecast ?? []).map((row, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-2 font-medium">{row.month}</td>
                    <td className="py-2 text-right">
                      {row.activeSubscriptions}
                    </td>
                    <td className="py-2 text-right font-semibold text-green-600">
                      {formatCurrency(row.forecast)}
                    </td>
                  </tr>
                ))}
                {(!forecast || forecast.length === 0) && (
                  <tr>
                    <td
                      colSpan={3}
                      className="py-6 text-center text-muted-foreground"
                    >
                      No active subscriptions to forecast
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reports</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link
              href="/admin/reports/recruiter"
              className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
            >
              <span className="text-sm">Recruiter Performance</span>
              <span className="text-muted-foreground text-xs">→</span>
            </Link>
            <Link
              href="/admin/reports/conversion"
              className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
            >
              <span className="text-sm">Conversion Report</span>
              <span className="text-muted-foreground text-xs">→</span>
            </Link>
            <Link
              href="/admin/reports/revenue"
              className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
            >
              <span className="text-sm">Monthly Revenue</span>
              <span className="text-muted-foreground text-xs">→</span>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Management</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link
              href="/admin/subscriptions"
              className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
            >
              <span className="text-sm">Subscription Management</span>
              <span className="text-muted-foreground text-xs">→</span>
            </Link>
            <Link
              href="/admin/invoices"
              className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
            >
              <span className="text-sm">Invoices</span>
              <span className="text-muted-foreground text-xs">→</span>
            </Link>
            <Link
              href="/admin/customers"
              className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
            >
              <span className="text-sm">Customers</span>
              <span className="text-muted-foreground text-xs">→</span>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
