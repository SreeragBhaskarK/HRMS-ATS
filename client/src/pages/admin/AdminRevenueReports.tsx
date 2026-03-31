import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function exportCSV(data: any) {
  const headers = [
    "Invoice ID",
    "Customer",
    "Amount",
    "Status",
    "Due Date",
    "Paid At",
  ];
  const csvRows = [headers.join(",")];
  for (const inv of data.invoices ?? []) {
    csvRows.push(
      [
        inv.id,
        `"${inv.customerName ?? "Unknown"}"`,
        (inv.amount / 100).toFixed(2),
        inv.status,
        inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : "",
        inv.paidAt ? new Date(inv.paidAt).toLocaleDateString() : "",
      ].join(",")
    );
  }
  const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "monthly-revenue.csv";
  a.click();
  URL.revokeObjectURL(url);
}

const statusColors: Record<string, string> = {
  paid: "text-green-600 border-green-600",
  pending: "text-yellow-600 border-yellow-600",
  overdue: "text-red-600 border-red-600",
  cancelled: "text-muted-foreground",
};

export default function AdminRevenueReports() {
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));

  const { data: report, isLoading } = trpc.reports.monthlyRevenue.useQuery({
    year: parseInt(year),
    month: parseInt(month),
  });

  const years = Array.from({ length: 5 }, (_, i) =>
    String(now.getFullYear() - i)
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Monthly Revenue Report</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Subscription invoice revenue breakdown
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => report && exportCSV(report)}
          disabled={!report || (report.invoices?.length ?? 0) === 0}
        >
          Export CSV
        </Button>
      </div>

      {/* Period Selector */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex gap-4 items-end">
            <div className="space-y-1">
              <Label>Month</Label>
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((m, i) => (
                    <SelectItem key={i + 1} value={String(i + 1)}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Year</Label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map(y => (
                    <SelectItem key={y} value={y}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      {!isLoading && report && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-xl font-bold">
                {formatCurrency(report.totalInvoiced)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Total Invoiced
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-xl font-bold text-green-600">
                {formatCurrency(report.collected)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Collected</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-xl font-bold text-yellow-600">
                {formatCurrency(report.pending)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Pending</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-xl font-bold text-red-600">
                {formatCurrency(report.overdue)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Overdue</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Invoice Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Invoices for {MONTHS[parseInt(month) - 1]} {year}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-10 bg-muted animate-pulse rounded" />
              ))}
            </div>
          ) : !report || (report.invoices?.length ?? 0) === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <p className="text-lg font-medium">No invoices found</p>
              <p className="text-sm mt-1">
                No subscription invoices for this period.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left px-4 py-3 font-medium">
                      Invoice #
                    </th>
                    <th className="text-left px-4 py-3 font-medium">
                      Customer
                    </th>
                    <th className="text-right px-4 py-3 font-medium">Amount</th>
                    <th className="text-center px-4 py-3 font-medium">
                      Status
                    </th>
                    <th className="text-left px-4 py-3 font-medium">
                      Due Date
                    </th>
                    <th className="text-left px-4 py-3 font-medium">Paid At</th>
                  </tr>
                </thead>
                <tbody>
                  {report.invoices.map((inv: any) => (
                    <tr
                      key={inv.id}
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs">#{inv.id}</td>
                      <td className="px-4 py-3 font-medium">
                        {inv.customerName ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {formatCurrency(inv.amount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge
                          variant="outline"
                          className={statusColors[inv.status] ?? ""}
                        >
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {inv.dueDate
                          ? new Date(inv.dueDate).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {inv.paidAt
                          ? new Date(inv.paidAt).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t bg-muted/30 font-semibold">
                    <td colSpan={2} className="px-4 py-3">
                      Total ({report.invoices.length} invoices)
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatCurrency(report.totalInvoiced)}
                    </td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
