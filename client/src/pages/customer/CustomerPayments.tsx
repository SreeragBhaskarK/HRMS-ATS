import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  CreditCard,
  Building2,
  CheckCircle,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  processing: "bg-green-100 text-green-700",
  completed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-gray-100 text-gray-700",
};

export default function CustomerPayments() {
  const [checkingOut, setCheckingOut] = useState<{
    id: number;
    method: string;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get("payment");
    if (payment === "success") {
      toast.success(
        "Payment completed successfully! Your invoice will be updated shortly."
      );
      window.history.replaceState({}, "", window.location.pathname);
    } else if (payment === "cancelled") {
      toast.info("Payment was cancelled.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const { data: invoices, isLoading: invLoading } =
    trpc.invoices.myInvoices.useQuery();
  const { data: payments, isLoading: payLoading } =
    trpc.payments.myPayments.useQuery();

  const checkoutMutation = trpc.payments.createCheckout.useMutation({
    onSuccess: data => {
      if (data.url) {
        toast.info("Redirecting to Stripe checkout...");
        window.open(data.url, "_blank");
      }
      setCheckingOut(null);
    },
    onError: e => {
      toast.error(e.message);
      setCheckingOut(null);
    },
  });

  const unpaidInvoices =
    (invoices as any[])?.filter(
      (i: any) => i.status === "sent" || i.status === "overdue"
    ) ?? [];
  const formatCurrency = (val: any) =>
    `$${Number(val ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  const handlePay = (invoiceId: number, method: "card" | "ach") => {
    setCheckingOut({ id: invoiceId, method });
    checkoutMutation.mutate({
      invoiceId,
      paymentMethod: method,
      origin: window.location.origin,
    });
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Payments</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your payments and billing
          </p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
          <CheckCircle
            size={18}
            className="text-green-600 mt-0.5 flex-shrink-0"
          />
          <div className="text-sm text-green-800">
            <span className="font-medium">
              Secure payments powered by Stripe.
            </span>{" "}
            You will be redirected to Stripe's secure checkout to complete your
            payment. Both card and ACH bank transfer are supported.
          </div>
        </div>

        {invLoading ? (
          <div className="flex items-center justify-center h-24">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        ) : unpaidInvoices.length > 0 ? (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <AlertCircle size={16} className="text-amber-500" />
                Outstanding Invoices
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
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
                        Amount Due
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Due Date
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Pay with Card
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Pay with ACH
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {unpaidInvoices.map((inv: any) => {
                      const isLoading = checkingOut?.id === inv.id;
                      return (
                        <tr key={inv.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                            {inv.invoiceNumber}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {inv.description || "—"}
                          </td>
                          <td className="px-4 py-3 font-bold text-foreground">
                            {formatCurrency(inv.total)}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {inv.dueDate
                              ? new Date(inv.dueDate).toLocaleDateString()
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <Button
                              size="sm"
                              disabled={isLoading}
                              onClick={() => handlePay(inv.id, "card")}
                            >
                              {isLoading && checkingOut?.method === "card" ? (
                                <Loader2
                                  size={13}
                                  className="mr-1.5 animate-spin"
                                />
                              ) : (
                                <CreditCard size={13} className="mr-1.5" />
                              )}
                              Card <ExternalLink size={11} className="ml-1" />
                            </Button>
                          </td>
                          <td className="px-4 py-3">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isLoading}
                              onClick={() => handlePay(inv.id, "ach")}
                            >
                              {isLoading && checkingOut?.method === "ach" ? (
                                <Loader2
                                  size={13}
                                  className="mr-1.5 animate-spin"
                                />
                              ) : (
                                <Building2 size={13} className="mr-1.5" />
                              )}
                              ACH <ExternalLink size={11} className="ml-1" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <CheckCircle size={32} className="text-green-500 mx-auto mb-3" />
              <div className="font-medium text-foreground">
                All invoices paid
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                You have no outstanding invoices.
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Payment History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {payLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Invoice
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Amount
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Method
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(payments as any[])?.map((item: any) => (
                      <tr key={item.payment.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                          {item.invoice?.invoiceNumber ?? "—"}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          {formatCurrency(item.payment.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {item.payment.method === "card" ? (
                              <CreditCard
                                size={13}
                                className="text-muted-foreground"
                              />
                            ) : (
                              <Building2
                                size={13}
                                className="text-muted-foreground"
                              />
                            )}
                            <span className="text-muted-foreground capitalize">
                              {item.payment.method?.replace("_", " ")}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[item.payment.status]}`}
                          >
                            {item.payment.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {new Date(
                            item.payment.createdAt
                          ).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                    {(!payments || (payments as any[]).length === 0) && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No payment history
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="text-xs text-muted-foreground text-center">
          🔒 Payments processed securely via Stripe. Test with card: 4242 4242
          4242 4242
        </div>
      </div>
    </CRMLayout>
  );
}
