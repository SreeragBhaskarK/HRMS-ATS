import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Download,
  BarChart2,
  FileText,
  Users,
  Target,
} from "lucide-react";
import { toast } from "sonner";

function downloadCSV(data: any[], filename: string) {
  if (!data.length) {
    toast.error("No data to export");
    return;
  }
  const headers = Object.keys(data[0]);
  const rows = data.map(row =>
    headers.map(h => JSON.stringify(row[h] ?? "")).join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`${filename} downloaded`);
}

export default function AdminReports() {
  const { data: stats } = trpc.dashboard.adminStats.useQuery();
  const { data: leads } = trpc.leads.list.useQuery({});
  const { data: customers } = trpc.customers.list.useQuery({});
  const { data: invoices } = trpc.invoices.list.useQuery({});

  const exportLeads = () => {
    const rows =
      (leads as any[])?.map((item: any) => ({
        ID: item.lead.id,
        Name: item.lead.name,
        Email: item.lead.email ?? "",
        Company: item.lead.company ?? "",
        Stage: item.stage?.name ?? "",
        Status: item.lead.status,
        Priority: item.lead.priority,
        Value: item.lead.value ?? 0,
        AssignedTo: item.assignedTo?.name ?? "",
        CreatedAt: new Date(item.lead.createdAt).toLocaleDateString(),
      })) ?? [];
    downloadCSV(rows, "leads_export.csv");
  };

  const exportCustomers = () => {
    const rows =
      (customers as any[])?.map((item: any) => ({
        ID: item.customer.id,
        Name: item.customer.name,
        Email: item.customer.email ?? "",
        Phone: item.customer.phone ?? "",
        Company: item.customer.company ?? "",
        TotalRevenue: item.customer.totalRevenue ?? 0,
        Status: item.customer.isActive ? "Active" : "Inactive",
        CreatedAt: new Date(item.customer.createdAt).toLocaleDateString(),
      })) ?? [];
    downloadCSV(rows, "customers_export.csv");
  };

  const exportInvoices = () => {
    const rows =
      (invoices as any[])?.map((item: any) => ({
        InvoiceNumber: item.invoice.invoiceNumber,
        Customer: item.customer?.name ?? "",
        Amount: item.invoice.amount,
        Tax: item.invoice.tax ?? 0,
        Total: item.invoice.total,
        Status: item.invoice.status,
        DueDate: item.invoice.dueDate
          ? new Date(item.invoice.dueDate).toLocaleDateString()
          : "",
        CreatedAt: new Date(item.invoice.createdAt).toLocaleDateString(),
      })) ?? [];
    downloadCSV(rows, "invoices_export.csv");
  };

  const formatCurrency = (val: any) =>
    `$${Number(val ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Reports & Exports
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Generate and download CRM reports
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-50 rounded-lg">
                  <Target size={18} className="text-green-600" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">
                    Total Leads
                  </div>
                  <div className="text-xl font-bold text-foreground">
                    {stats?.leadsStats?.total ?? 0}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-50 rounded-lg">
                  <Users size={18} className="text-green-600" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">
                    Total Customers
                  </div>
                  <div className="text-xl font-bold text-foreground">
                    {stats?.customerStats?.total ?? 0}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-50 rounded-lg">
                  <FileText size={18} className="text-purple-600" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">
                    Total Invoices
                  </div>
                  <div className="text-xl font-bold text-foreground">
                    {(invoices as any[])?.length ?? 0}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-50 rounded-lg">
                  <BarChart2 size={18} className="text-emerald-600" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Revenue</div>
                  <div className="text-xl font-bold text-foreground">
                    {formatCurrency(stats?.revenueStats?.totalRevenue)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Export Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Target size={16} className="text-green-600" />
                Leads Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm text-muted-foreground">
                Export all leads with stage, status, value, and assignment data.
              </div>
              <div className="bg-muted/40 rounded-lg p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total leads</span>
                  <span className="font-medium">
                    {stats?.leadsStats?.total ?? 0}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Open</span>
                  <span className="font-medium text-green-600">
                    {stats?.leadsStats?.open ?? 0}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Won</span>
                  <span className="font-medium text-green-600">
                    {stats?.leadsStats?.won ?? 0}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Pipeline value</span>
                  <span className="font-medium">
                    {formatCurrency(stats?.leadsStats?.totalValue)}
                  </span>
                </div>
              </div>
              <Button
                onClick={exportLeads}
                className="w-full"
                variant="outline"
                size="sm"
              >
                <Download size={14} className="mr-1.5" />
                Export CSV
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Users size={16} className="text-green-600" />
                Customers Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm text-muted-foreground">
                Export customer list with contact info and revenue data.
              </div>
              <div className="bg-muted/40 rounded-lg p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total customers</span>
                  <span className="font-medium">
                    {stats?.customerStats?.total ?? 0}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Active</span>
                  <span className="font-medium text-green-600">
                    {stats?.customerStats?.active ?? 0}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Total revenue</span>
                  <span className="font-medium">
                    {formatCurrency(stats?.customerStats?.totalRevenue)}
                  </span>
                </div>
              </div>
              <Button
                onClick={exportCustomers}
                className="w-full"
                variant="outline"
                size="sm"
              >
                <Download size={14} className="mr-1.5" />
                Export CSV
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FileText size={16} className="text-purple-600" />
                Invoices Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm text-muted-foreground">
                Export invoice data with payment status and amounts.
              </div>
              <div className="bg-muted/40 rounded-lg p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total invoices</span>
                  <span className="font-medium">
                    {(invoices as any[])?.length ?? 0}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Collected</span>
                  <span className="font-medium text-green-600">
                    {formatCurrency(stats?.revenueStats?.totalRevenue)}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Pending</span>
                  <span className="font-medium text-amber-600">
                    {formatCurrency(stats?.revenueStats?.pendingRevenue)}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Overdue</span>
                  <span className="font-medium text-red-500">
                    {stats?.revenueStats?.overdueCount ?? 0} invoices
                  </span>
                </div>
              </div>
              <Button
                onClick={exportInvoices}
                className="w-full"
                variant="outline"
                size="sm"
              >
                <Download size={14} className="mr-1.5" />
                Export CSV
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </CRMLayout>
  );
}
