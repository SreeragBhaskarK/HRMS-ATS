import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

const statusColors: Record<string, string> = {
  active: "text-green-600 border-green-600",
  paused: "text-yellow-600 border-yellow-600",
  cancelled: "text-red-600 border-red-600",
  completed: "text-green-600 border-green-600",
};

const invoiceStatusColors: Record<string, string> = {
  paid: "text-green-600 border-green-600",
  pending: "text-yellow-600 border-yellow-600",
  overdue: "text-red-600 border-red-600",
  cancelled: "text-muted-foreground",
};

export default function AdminSubscriptions() {
  const utils = trpc.useUtils();

  const [showCreate, setShowCreate] = useState(false);
  const [showInvoices, setShowInvoices] = useState<number | null>(null);
  const [showCreateInvoice, setShowCreateInvoice] = useState<number | null>(
    null
  );
  const [showRecordPayment, setShowRecordPayment] = useState<{
    subId: number;
    invoiceId: number;
  } | null>(null);
  const [editSub, setEditSub] = useState<any>(null);

  // Form state
  const [form, setForm] = useState({
    customerId: "",
    title: "",
    totalAmount: "",
    monthlyAmount: "",
    durationMonths: "12",
    startDate: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [invoiceForm, setInvoiceForm] = useState({
    amount: "",
    dueDate: "",
    notes: "",
  });
  const [paymentAmount, setPaymentAmount] = useState("");

  const { data: subscriptions, isLoading } = trpc.subscriptions.list.useQuery(
    {}
  );
  const { data: customers } = trpc.customers.list.useQuery({});
  const { data: invoices } = trpc.subscriptions.invoices.useQuery(
    { subscriptionId: showInvoices ?? undefined },
    { enabled: showInvoices !== null }
  );

  const createMutation = trpc.subscriptions.create.useMutation({
    onSuccess: () => {
      utils.subscriptions.list.invalidate();
      setShowCreate(false);
      setForm({
        customerId: "",
        title: "",
        totalAmount: "",
        monthlyAmount: "",
        durationMonths: "12",
        startDate: new Date().toISOString().split("T")[0],
        notes: "",
      });
      toast.success("Subscription created");
    },
    onError: e => toast.error(e.message),
  });

  const updateMutation = trpc.subscriptions.update.useMutation({
    onSuccess: () => {
      utils.subscriptions.list.invalidate();
      setEditSub(null);
      toast.success("Subscription updated");
    },
    onError: e => toast.error(e.message),
  });

  const deleteMutation = trpc.subscriptions.delete.useMutation({
    onSuccess: () => {
      utils.subscriptions.list.invalidate();
      toast.success("Subscription deleted");
    },
  });

  const createInvoiceMutation = trpc.subscriptions.createInvoice.useMutation({
    onSuccess: () => {
      utils.subscriptions.invoices.invalidate();
      setShowCreateInvoice(null);
      setInvoiceForm({ amount: "", dueDate: "", notes: "" });
      toast.success("Invoice created");
    },
    onError: e => toast.error(e.message),
  });

  const recordPaymentMutation = trpc.subscriptions.recordPayment.useMutation({
    onSuccess: () => {
      utils.subscriptions.list.invalidate();
      utils.subscriptions.invoices.invalidate();
      setShowRecordPayment(null);
      setPaymentAmount("");
      toast.success("Payment recorded");
    },
    onError: e => toast.error(e.message),
  });

  const updateInvoiceMutation = trpc.subscriptions.updateInvoice.useMutation({
    onSuccess: () => {
      utils.subscriptions.invoices.invalidate();
      utils.subscriptions.list.invalidate();
      toast.success("Invoice updated");
    },
  });

  const handleCreate = () => {
    if (
      !form.customerId ||
      !form.title ||
      !form.totalAmount ||
      !form.monthlyAmount
    ) {
      toast.error("Please fill all required fields");
      return;
    }
    createMutation.mutate({
      customerId: parseInt(form.customerId),
      title: form.title,
      totalAmount: Math.round(parseFloat(form.totalAmount) * 100),
      monthlyAmount: Math.round(parseFloat(form.monthlyAmount) * 100),
      durationMonths: parseInt(form.durationMonths),
      startDate: new Date(form.startDate),
      notes: form.notes || undefined,
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Subscription Management</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage customer subscription plans and invoices
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>+ New Subscription</Button>
      </div>

      {/* Subscriptions Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-12 bg-muted animate-pulse rounded" />
              ))}
            </div>
          ) : !subscriptions || subscriptions.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <p className="text-lg font-medium">No subscriptions yet</p>
              <p className="text-sm mt-1">
                Create a subscription to get started.
              </p>
              <Button className="mt-4" onClick={() => setShowCreate(true)}>
                Create First Subscription
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left px-4 py-3 font-medium">Plan</th>
                    <th className="text-left px-4 py-3 font-medium">
                      Customer
                    </th>
                    <th className="text-right px-4 py-3 font-medium">
                      Monthly
                    </th>
                    <th className="text-right px-4 py-3 font-medium">Total</th>
                    <th className="text-right px-4 py-3 font-medium">Paid</th>
                    <th className="text-right px-4 py-3 font-medium">
                      Balance
                    </th>
                    <th className="text-center px-4 py-3 font-medium">
                      Status
                    </th>
                    <th className="text-left px-4 py-3 font-medium">
                      Next Due
                    </th>
                    <th className="text-right px-4 py-3 font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((sub: any) => (
                    <tr
                      key={sub.id}
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium">
                        {sub.sub?.title}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {sub.sub?.customerName ?? `#${sub.sub?.customerId}`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(sub.sub?.monthlyAmount ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(sub.sub?.totalAmount ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right text-green-600">
                        {formatCurrency(sub.sub?.paidAmount ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right text-red-600">
                        {formatCurrency(sub.sub?.remainingBalance ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge
                          variant="outline"
                          className={statusColors[sub.sub?.status ?? ""] ?? ""}
                        >
                          {sub.sub?.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {sub.sub?.nextDueDate
                          ? new Date(sub.sub.nextDueDate).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowInvoices(sub.sub?.id ?? 0)}
                          >
                            Invoices
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditSub(sub.sub)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => {
                              if (confirm("Delete this subscription?"))
                                deleteMutation.mutate({ id: sub.sub?.id ?? 0 });
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Subscription Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Subscription</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Customer *</Label>
              <Select
                value={form.customerId}
                onValueChange={v => setForm(f => ({ ...f, customerId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  {(customers ?? []).map((c: any) => (
                    <SelectItem
                      key={c.customer.id}
                      value={String(c.customer.id)}
                    >
                      {c.customer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Plan Title *</Label>
              <Input
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Premium Training Plan"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Total Amount ($) *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.totalAmount}
                  onChange={e =>
                    setForm(f => ({ ...f, totalAmount: e.target.value }))
                  }
                  placeholder="1200.00"
                />
              </div>
              <div className="space-y-1">
                <Label>Monthly Amount ($) *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.monthlyAmount}
                  onChange={e =>
                    setForm(f => ({ ...f, monthlyAmount: e.target.value }))
                  }
                  placeholder="100.00"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Duration (months)</Label>
                <Input
                  type="number"
                  min="1"
                  value={form.durationMonths}
                  onChange={e =>
                    setForm(f => ({ ...f, durationMonths: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={e =>
                    setForm(f => ({ ...f, startDate: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Subscription Dialog */}
      <Dialog open={!!editSub} onOpenChange={() => setEditSub(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Subscription</DialogTitle>
          </DialogHeader>
          {editSub && (
            <div className="space-y-4">
              <div className="space-y-1">
                <Label>Plan Title</Label>
                <Input
                  value={editSub.title}
                  onChange={e =>
                    setEditSub((s: any) => ({ ...s, title: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select
                  value={editSub.status}
                  onValueChange={v =>
                    setEditSub((s: any) => ({ ...s, status: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Notes</Label>
                <Textarea
                  value={editSub.notes ?? ""}
                  onChange={e =>
                    setEditSub((s: any) => ({ ...s, notes: e.target.value }))
                  }
                  rows={2}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditSub(null)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                updateMutation.mutate({
                  id: editSub.id,
                  title: editSub.title,
                  status: editSub.status,
                  notes: editSub.notes,
                })
              }
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invoices Dialog */}
      <Dialog
        open={showInvoices !== null}
        onOpenChange={() => setShowInvoices(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Subscription Invoices</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Button
              size="sm"
              onClick={() => {
                setShowCreateInvoice(showInvoices);
                setShowInvoices(null);
              }}
            >
              + Add Invoice
            </Button>
            {!invoices || invoices.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-6">
                No invoices yet.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">#</th>
                    <th className="text-right py-2 font-medium">Amount</th>
                    <th className="text-center py-2 font-medium">Status</th>
                    <th className="text-left py-2 font-medium">Due Date</th>
                    <th className="text-right py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv: any) => (
                    <tr key={inv.id} className="border-b last:border-0">
                      <td className="py-2 font-mono text-xs">#{inv.id}</td>
                      <td className="py-2 text-right">
                        {formatCurrency(inv.amount)}
                      </td>
                      <td className="py-2 text-center">
                        <Badge
                          variant="outline"
                          className={invoiceStatusColors[inv.status] ?? ""}
                        >
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="py-2 text-muted-foreground text-xs">
                        {inv.dueDate
                          ? new Date(inv.dueDate).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="py-2 text-right">
                        {inv.status !== "paid" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-green-600"
                            onClick={() => {
                              setShowRecordPayment({
                                subId: inv.subscriptionId,
                                invoiceId: inv.id,
                              });
                              setPaymentAmount(String(inv.amount / 100));
                            }}
                          >
                            Mark Paid
                          </Button>
                        )}
                        {inv.status === "pending" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600"
                            onClick={() =>
                              updateInvoiceMutation.mutate({
                                id: inv.id,
                                status: "overdue",
                              })
                            }
                          >
                            Mark Overdue
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Invoice Dialog */}
      <Dialog
        open={showCreateInvoice !== null}
        onOpenChange={() => setShowCreateInvoice(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Invoice</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Amount ($) *</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={invoiceForm.amount}
                onChange={e =>
                  setInvoiceForm(f => ({ ...f, amount: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Due Date *</Label>
              <Input
                type="date"
                value={invoiceForm.dueDate}
                onChange={e =>
                  setInvoiceForm(f => ({ ...f, dueDate: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea
                value={invoiceForm.notes}
                onChange={e =>
                  setInvoiceForm(f => ({ ...f, notes: e.target.value }))
                }
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateInvoice(null)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                const sub = subscriptions?.find(
                  (s: any) => s.sub?.id === showCreateInvoice
                );
                if (!sub || !invoiceForm.amount || !invoiceForm.dueDate) return;
                createInvoiceMutation.mutate({
                  subscriptionId: showCreateInvoice!,
                  customerId: sub.sub.customerId,
                  amount: Math.round(parseFloat(invoiceForm.amount) * 100),
                  dueDate: new Date(invoiceForm.dueDate),
                  notes: invoiceForm.notes || undefined,
                });
              }}
              disabled={createInvoiceMutation.isPending}
            >
              {createInvoiceMutation.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog
        open={showRecordPayment !== null}
        onOpenChange={() => setShowRecordPayment(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Payment Amount ($)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={paymentAmount}
                onChange={e => setPaymentAmount(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowRecordPayment(null)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!showRecordPayment || !paymentAmount) return;
                recordPaymentMutation.mutate({
                  subscriptionId: showRecordPayment.subId,
                  amountCents: Math.round(parseFloat(paymentAmount) * 100),
                  invoiceId: showRecordPayment.invoiceId,
                });
              }}
              disabled={recordPaymentMutation.isPending}
            >
              {recordPaymentMutation.isPending
                ? "Recording..."
                : "Record Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
