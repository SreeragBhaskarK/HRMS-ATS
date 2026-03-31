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
import { Loader2, Plus, Edit, UserX, Search } from "lucide-react";
import { toast } from "sonner";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  company: "",
  address: "",
  assignedTrainerId: "",
  assignedStaffId: "",
  notes: "",
};

export default function AdminCustomers() {
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editCustomer, setEditCustomer] = useState<any>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const {
    data: customers,
    isLoading,
    refetch,
  } = trpc.customers.list.useQuery({ search: search || undefined });
  const { data: users } = trpc.users.list.useQuery({});
  const createMutation = trpc.customers.create.useMutation({
    onSuccess: () => {
      toast.success("Customer created");
      refetch();
      closeDialog();
    },
  });
  const updateMutation = trpc.customers.update.useMutation({
    onSuccess: () => {
      toast.success("Customer updated");
      refetch();
      closeDialog();
    },
  });
  const deleteMutation = trpc.customers.delete.useMutation({
    onSuccess: () => {
      toast.success("Customer deactivated");
      refetch();
    },
  });

  const trainers = (users as any[])?.filter(u => u.role === "trainer") ?? [];
  const staff =
    (users as any[])?.filter(u => ["admin", "staff"].includes(u.role)) ?? [];

  const openCreate = () => {
    setEditCustomer(null);
    setForm({ ...emptyForm });
    setShowDialog(true);
  };
  const openEdit = (c: any) => {
    setEditCustomer(c);
    setForm({
      name: c.name,
      email: c.email ?? "",
      phone: c.phone ?? "",
      company: c.company ?? "",
      address: c.address ?? "",
      assignedTrainerId: c.assignedTrainerId?.toString() ?? "",
      assignedStaffId: c.assignedStaffId?.toString() ?? "",
      notes: c.notes ?? "",
    });
    setShowDialog(true);
  };
  const closeDialog = () => {
    setShowDialog(false);
    setEditCustomer(null);
    setForm({ ...emptyForm });
  };

  const handleSubmit = () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    const payload: any = {
      ...form,
      assignedTrainerId: form.assignedTrainerId
        ? Number(form.assignedTrainerId)
        : undefined,
      assignedStaffId: form.assignedStaffId
        ? Number(form.assignedStaffId)
        : undefined,
    };
    if (editCustomer)
      updateMutation.mutate({ id: editCustomer.id, ...payload });
    else createMutation.mutate(payload);
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Customers</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Manage all customer accounts
            </p>
          </div>
          <Button onClick={openCreate} size="sm">
            <Plus size={14} className="mr-1.5" />
            Add Customer
          </Button>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                placeholder="Search customers..."
                className="pl-9"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Customers ({(customers as any[])?.length ?? 0})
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
                        Name
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Company
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Contact
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Revenue
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(customers as any[])?.map((item: any) => {
                      const c = item.customer;
                      return (
                        <tr
                          key={c.id}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <span className="text-primary text-xs font-semibold">
                                  {c.name?.charAt(0)?.toUpperCase()}
                                </span>
                              </div>
                              <span className="font-medium text-foreground">
                                {c.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {c.company ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-foreground">
                              {c.email ?? "—"}
                            </div>
                            {c.phone && (
                              <div className="text-xs text-muted-foreground">
                                {c.phone}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-medium text-foreground">
                            ${Number(c.totalRevenue ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={c.isActive ? "default" : "secondary"}
                              className={`text-xs ${c.isActive ? "bg-green-100 text-green-700 hover:bg-green-100" : ""}`}
                            >
                              {c.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2"
                                onClick={() => openEdit(c)}
                              >
                                <Edit size={13} />
                              </Button>
                              {c.isActive && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-red-500 hover:text-red-600 hover:bg-red-50"
                                  onClick={() =>
                                    deleteMutation.mutate({ id: c.id })
                                  }
                                >
                                  <UserX size={13} />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {(!customers || (customers as any[]).length === 0) && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No customers found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={showDialog} onOpenChange={closeDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editCustomer ? "Edit Customer" : "Add Customer"}
              </DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3 py-2">
              <div className="col-span-2 space-y-1.5">
                <Label>Name *</Label>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={e =>
                    setForm(f => ({ ...f, email: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input
                  value={form.phone}
                  onChange={e =>
                    setForm(f => ({ ...f, phone: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Company</Label>
                <Input
                  value={form.company}
                  onChange={e =>
                    setForm(f => ({ ...f, company: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Assign Trainer</Label>
                <Select
                  value={form.assignedTrainerId}
                  onValueChange={v =>
                    setForm(f => ({ ...f, assignedTrainerId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select trainer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {trainers.map((u: any) => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Assign Staff</Label>
                <Select
                  value={form.assignedStaffId}
                  onValueChange={v =>
                    setForm(f => ({ ...f, assignedStaffId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select staff" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {staff.map((u: any) => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Address</Label>
                <Input
                  value={form.address}
                  onChange={e =>
                    setForm(f => ({ ...f, address: e.target.value }))
                  }
                />
              </div>
              <div className="col-span-2 space-y-1.5">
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
              <Button variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                {editCustomer ? "Save Changes" : "Create Customer"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
