import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Edit, Download, FileText } from "lucide-react";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  sent: "bg-green-100 text-green-700",
  paid: "bg-green-100 text-green-700",
  overdue: "bg-red-100 text-red-700",
  cancelled: "bg-gray-100 text-gray-500",
};

export default function AdminInvoices() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [editInvoice, setEditInvoice] = useState<any>(null);
  const [form, setForm] = useState({
    customerId: "",
    amount: "",
    tax: "0",
    total: "",
    description: "",
    notes: "",
  });

  const {
    data: invoices,
    isLoading,
    refetch,
  } = trpc.invoices.list.useQuery({
    status: statusFilter === "all" ? undefined : statusFilter,
  });
  const { data: customers } = trpc.customers.list.useQuery({});
  const createMutation = trpc.invoices.create.useMutation({
    onSuccess: () => {
      toast.success("Invoice created");
      refetch();
      setShowCreate(false);
    },
  });
  const updateMutation = trpc.invoices.update.useMutation({
    onSuccess: () => {
      toast.success("Invoice updated");
      refetch();
      setEditInvoice(null);
    },
  });

  const formatCurrency = (val: any) =>
    `$${Number(val ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Invoices</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Manage all customer invoices
            </p>
          </div>
          <Button onClick={() => setShowCreate(true)} size="sm">
            <Plus size={14} className="mr-1.5" />
            Create Invoice
          </Button>
        </div>

        <Card>
          <CardContent className="p-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Invoices ({(invoices as any[])?.length ?? 0})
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
                        Customer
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
                    {(invoices as any[])?.map((item: any) => {
                      const inv = item.invoice;
                      return (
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
                          <td className="px-4 py-3 text-foreground">
                            {item.customer?.name ?? "—"}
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
                                onClick={() => setEditInvoice(inv)}
                              >
                                <Edit size={13} />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2"
                                onClick={() =>
                                  toast.info("PDF download coming soon")
                                }
                              >
                                <Download size={13} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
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

        {/* Create Invoice Dialog */}
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Invoice</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label>Customer *</Label>
                <Select
                  value={form.customerId}
                  onValueChange={v => setForm(f => ({ ...f, customerId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {(customers as any[])?.map((item: any) => (
                      <SelectItem
                        key={item.customer.id}
                        value={item.customer.id.toString()}
                      >
                        {item.customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Amount ($)</Label>
                  <Input
                    type="number"
                    value={form.amount}
                    onChange={e => {
                      const a = e.target.value;
                      const t = (Number(a) + Number(form.tax)).toFixed(2);
                      setForm(f => ({ ...f, amount: a, total: t }));
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Tax ($)</Label>
                  <Input
                    type="number"
                    value={form.tax}
                    onChange={e => {
                      const t = e.target.value;
                      const total = (Number(form.amount) + Number(t)).toFixed(
                        2
                      );
                      setForm(f => ({ ...f, tax: t, total }));
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Total ($)</Label>
                  <Input
                    type="number"
                    value={form.total}
                    onChange={e =>
                      setForm(f => ({ ...f, total: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Input
                  value={form.description}
                  onChange={e =>
                    setForm(f => ({ ...f, description: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Textarea
                  value={form.notes}
                  onChange={e =>
                    setForm(f => ({ ...f, notes: e.target.value }))
                  }
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!form.customerId || !form.amount || !form.total) {
                    toast.error("Customer, amount, and total are required");
                    return;
                  }
                  createMutation.mutate({
                    customerId: Number(form.customerId),
                    amount: form.amount,
                    tax: form.tax,
                    total: form.total,
                    description: form.description,
                    notes: form.notes,
                  });
                }}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                Create Invoice
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Status Dialog */}
        <Dialog open={!!editInvoice} onOpenChange={() => setEditInvoice(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Invoice Status</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={editInvoice?.status}
                  onValueChange={v =>
                    setEditInvoice((i: any) => ({ ...i, status: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditInvoice(null)}>
                Cancel
              </Button>
              <Button
                onClick={() =>
                  updateMutation.mutate({
                    id: editInvoice.id,
                    status: editInvoice.status,
                  })
                }
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
