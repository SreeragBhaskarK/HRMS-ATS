import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  sent: "bg-green-100 text-green-700",
  paid: "bg-green-100 text-green-700",
  overdue: "bg-red-100 text-red-700",
  cancelled: "bg-gray-100 text-gray-500",
};

export default function CustomerInvoices() {
  const [, navigate] = useLocation();
  const { data: invoices, isLoading } = trpc.invoices.myInvoices.useQuery();
  const formatCurrency = (val: any) =>
    `$${Number(val ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  const handleDownload = (inv: any) => {
    // Generate simple HTML invoice and trigger print/download
    const html = `
      <html><head><title>Invoice ${inv.invoiceNumber}</title>
      <style>body{font-family:sans-serif;padding:40px;max-width:600px;margin:0 auto}
      h1{color:#1e40af}table{width:100%;border-collapse:collapse;margin-top:20px}
      th,td{padding:10px;border:1px solid #e5e7eb;text-align:left}th{background:#f3f4f6}
      .total{font-size:1.2em;font-weight:bold;color:#1e40af}</style></head>
      <body>
        <h1>Invoice</h1>
        <p><strong>Invoice #:</strong> ${inv.invoiceNumber}</p>
        <p><strong>Date:</strong> ${new Date(inv.createdAt).toLocaleDateString()}</p>
        <p><strong>Status:</strong> ${inv.status}</p>
        ${inv.description ? `<p><strong>Description:</strong> ${inv.description}</p>` : ""}
        <table>
          <tr><th>Item</th><th>Amount</th></tr>
          <tr><td>${inv.description || "Services"}</td><td>${formatCurrency(inv.amount)}</td></tr>
          ${Number(inv.tax) > 0 ? `<tr><td>Tax</td><td>${formatCurrency(inv.tax)}</td></tr>` : ""}
          <tr><td class="total">Total</td><td class="total">${formatCurrency(inv.total)}</td></tr>
        </table>
        ${inv.notes ? `<p style="margin-top:20px;color:#6b7280">${inv.notes}</p>` : ""}
      </body></html>
    `;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoice-${inv.invoiceNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Invoice downloaded");
  };

  const unpaidInvoices =
    (invoices as any[])?.filter(
      (i: any) => i.status === "sent" || i.status === "overdue"
    ) ?? [];

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Invoices</h1>
          <p className="text-muted-foreground text-sm mt-1">
            View and download your invoices
          </p>
        </div>

        {unpaidInvoices.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center justify-between">
            <div>
              <div className="font-medium text-amber-900">
                You have {unpaidInvoices.length} unpaid invoice
                {unpaidInvoices.length > 1 ? "s" : ""}
              </div>
              <div className="text-sm text-amber-700">
                Total due:{" "}
                {`$${unpaidInvoices.reduce((s: number, i: any) => s + Number(i.total ?? 0), 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
              </div>
            </div>
            <Button size="sm" onClick={() => navigate("/customer/payments")}>
              Pay Now
            </Button>
          </div>
        )}

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              All Invoices ({(invoices as any[])?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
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
                        Description
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Amount
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Total
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Due Date
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(invoices as any[])?.map((inv: any) => (
                      <tr
                        key={inv.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <FileText
                              size={14}
                              className="text-muted-foreground"
                            />
                            <span className="font-mono text-xs font-medium text-foreground">
                              {inv.invoiceNumber}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {inv.description || "—"}
                        </td>
                        <td className="px-4 py-3 text-foreground">
                          {formatCurrency(inv.amount)}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          {formatCurrency(inv.total)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[inv.status]}`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {inv.dueDate
                            ? new Date(inv.dueDate).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              onClick={() => handleDownload(inv)}
                            >
                              <Download size={13} />
                            </Button>
                            {(inv.status === "sent" ||
                              inv.status === "overdue") && (
                              <Button
                                size="sm"
                                variant="default"
                                className="h-7 px-3 text-xs"
                                onClick={() => navigate("/customer/payments")}
                              >
                                Pay
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!invoices || (invoices as any[]).length === 0) && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No invoices found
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
