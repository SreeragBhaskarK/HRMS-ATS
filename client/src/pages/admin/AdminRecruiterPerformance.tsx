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

function exportCSV(
  rows: any[],
  stages: { stageId: number; stageName: string }[]
) {
  const headers = ["Recruiter", "Total Leads", ...stages.map(s => s.stageName)];
  const csvRows = [headers.join(",")];
  for (const row of rows) {
    const cells = [
      `"${row.name}"`,
      row.total,
      ...stages.map(
        s => row.stages.find((rs: any) => rs.stageId === s.stageId)?.count ?? 0
      ),
    ];
    csvRows.push(cells.join(","));
  }
  const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "recruiter-performance.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminRecruiterPerformance() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [recruiterId, setRecruiterId] = useState<string>("all");

  const { data: allUsers } = trpc.users.list.useQuery({ role: "staff" });
  const { data: report, isLoading } =
    trpc.reports.recruiterPerformance.useQuery({
      fromDate: fromDate ? new Date(fromDate) : undefined,
      toDate: toDate ? new Date(toDate) : undefined,
      recruiterId: recruiterId !== "all" ? parseInt(recruiterId) : undefined,
    });

  const stages = report?.[0]?.stages ?? [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Recruiter Performance</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Stage-wise lead counts per recruiter
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => report && exportCSV(report, stages)}
          disabled={!report || report.length === 0}
        >
          Export CSV
        </Button>
      </div>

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
                    <th className="text-center px-4 py-3 font-medium">Total</th>
                    {stages.map(s => (
                      <th
                        key={s.stageId}
                        className="text-center px-4 py-3 font-medium whitespace-nowrap"
                      >
                        {s.stageName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.map(row => (
                    <tr
                      key={row.userId}
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium">{row.name}</td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="secondary">{row.total}</Badge>
                      </td>
                      {stages.map(s => {
                        const stageRow = row.stages.find(
                          rs => rs.stageId === s.stageId
                        );
                        const count = stageRow?.count ?? 0;
                        return (
                          <td key={s.stageId} className="px-4 py-3 text-center">
                            {count > 0 ? (
                              <Badge variant="outline">{count}</Badge>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t bg-muted/30 font-semibold">
                    <td className="px-4 py-3">Total</td>
                    <td className="px-4 py-3 text-center">
                      {report.reduce((s, r) => s + r.total, 0)}
                    </td>
                    {stages.map(s => (
                      <td key={s.stageId} className="px-4 py-3 text-center">
                        {report.reduce(
                          (sum, r) =>
                            sum +
                            (r.stages.find(rs => rs.stageId === s.stageId)
                              ?.count ?? 0),
                          0
                        )}
                      </td>
                    ))}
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
