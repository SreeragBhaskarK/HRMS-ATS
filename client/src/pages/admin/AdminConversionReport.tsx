import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

function exportCSV(rows: any[]) {
  const headers = [
    "Recruiter",
    "Leads Worked",
    "Converted",
    "Conversion Rate (%)",
  ];
  const csvRows = [headers.join(",")];
  for (const row of rows) {
    csvRows.push(
      [
        `"${row.name}"`,
        row.leadsWorked,
        row.converted,
        row.conversionRate,
      ].join(",")
    );
  }
  const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "conversion-report.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function ConversionBar({ rate }: { rate: number }) {
  const color =
    rate >= 50 ? "bg-green-500" : rate >= 25 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
        <div
          className={`h-full ${color} transition-all`}
          style={{ width: `${rate}%` }}
        />
      </div>
      <span className="text-xs font-medium w-10 text-right">{rate}%</span>
    </div>
  );
}

export default function AdminConversionReport() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [recruiterId, setRecruiterId] = useState<string>("all");

  const { data: allUsers } = trpc.users.list.useQuery({ role: "staff" });
  const { data: report, isLoading } = trpc.reports.conversionReport.useQuery({
    fromDate: fromDate ? new Date(fromDate) : undefined,
    toDate: toDate ? new Date(toDate) : undefined,
    recruiterId: recruiterId !== "all" ? parseInt(recruiterId) : undefined,
  });

  const totalWorked = (report ?? []).reduce((s, r) => s + r.leadsWorked, 0);
  const totalConverted = (report ?? []).reduce((s, r) => s + r.converted, 0);
  const overallRate =
    totalWorked > 0 ? Math.round((totalConverted / totalWorked) * 100) : 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Conversion Report</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Leads worked vs customers converted
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => report && exportCSV(report)}
          disabled={!report || report.length === 0}
        >
          Export CSV
        </Button>
      </div>

      {/* Summary Cards */}
      {report && report.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-green-600">
                {totalWorked}
              </div>
              <p className="text-sm text-muted-foreground">
                Total Leads Worked
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-green-600">
                {totalConverted}
              </div>
              <p className="text-sm text-muted-foreground">Total Converted</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-purple-600">
                {overallRate}%
              </div>
              <p className="text-sm text-muted-foreground">
                Overall Conversion Rate
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <Label htmlFor="fromDate">From Date</Label>
              <Input
                id="fromDate"
                type="date"
                value={fromDate}
                onChange={e => setFromDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="toDate">To Date</Label>
              <Input
                id="toDate"
                type="date"
                value={toDate}
                onChange={e => setToDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Recruiter</Label>
              <Select value={recruiterId} onValueChange={setRecruiterId}>
                <SelectTrigger>
                  <SelectValue placeholder="All Recruiters" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Recruiters</SelectItem>
                  {(allUsers ?? []).map(u => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {(fromDate || toDate || recruiterId !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setRecruiterId("all");
              }}
            >
              Clear Filters
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Report Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-10 bg-muted animate-pulse rounded" />
              ))}
            </div>
          ) : !report || report.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <p className="text-lg font-medium">No data found</p>
              <p className="text-sm mt-1">
                No recruiter assignments match the selected filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left px-4 py-3 font-medium">
                      Recruiter
                    </th>
                    <th className="text-center px-4 py-3 font-medium">
                      Leads Worked
                    </th>
                    <th className="text-center px-4 py-3 font-medium">
                      Converted
                    </th>
                    <th className="text-left px-4 py-3 font-medium min-w-[180px]">
                      Conversion Rate
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report
                    .slice()
                    .sort((a, b) => b.conversionRate - a.conversionRate)
                    .map(row => (
                      <tr
                        key={row.userId}
                        className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium">{row.name}</td>
                        <td className="px-4 py-3 text-center">
                          <Badge variant="secondary">{row.leadsWorked}</Badge>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Badge
                            variant="outline"
                            className="text-green-600 border-green-600"
                          >
                            {row.converted}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <ConversionBar rate={row.conversionRate} />
                        </td>
                      </tr>
                    ))}
                </tbody>
                <tfoot>
                  <tr className="border-t bg-muted/30 font-semibold">
                    <td className="px-4 py-3">Total</td>
                    <td className="px-4 py-3 text-center">{totalWorked}</td>
                    <td className="px-4 py-3 text-center">{totalConverted}</td>
                    <td className="px-4 py-3">
                      <ConversionBar rate={overallRate} />
                    </td>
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
