import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Search, Edit2, Target, Upload } from "lucide-react";
import { toast } from "sonner";
import ImportLeadsModal from "@/components/ImportLeadsModal";

const priorityColors: Record<string, string> = {
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-green-100 text-green-700",
};

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  company: "",
  source: "",
  notes: "",
  priority: "medium" as any,
  value: "",
};

export default function StaffLeads() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });

  const { data: permissions } = trpc.permissions.list.useQuery({
    role: "staff",
  });
  const perms = (permissions as any[])?.find((p: any) => p.module === "leads");
  const canCreate = perms?.canCreate ?? true;
  const canEdit = perms?.canEdit ?? true;

  const { data, isLoading, refetch } = trpc.leads.list.useQuery({
    assignedToId: user?.id,
  });
  const { data: stages } = trpc.leadStages.list.useQuery();

  const createMutation = trpc.leads.create.useMutation({
    onSuccess: () => {
      toast.success("Lead created");
      refetch();
      setShowDialog(false);
      setForm({ ...emptyForm });
    },
    onError: e => toast.error(e.message),
  });
  const updateMutation = trpc.leads.update.useMutation({
    onSuccess: () => {
      toast.success("Lead updated");
      refetch();
      setShowDialog(false);
      setEditItem(null);
    },
    onError: e => toast.error(e.message),
  });

  const items = (data as any[]) ?? [];
  const filtered = items.filter(
    (item: any) =>
      !search ||
      item.lead.name?.toLowerCase().includes(search.toLowerCase()) ||
      item.lead.company?.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setEditItem(null);
    setForm({ ...emptyForm });
    setShowDialog(true);
  };
  const openEdit = (item: any) => {
    setEditItem(item);
    setForm({
      name: item.lead.name,
      email: item.lead.email ?? "",
      phone: item.lead.phone ?? "",
      company: item.lead.company ?? "",
      source: item.lead.source ?? "",
      notes: item.lead.notes ?? "",
      priority: item.lead.priority,
      value: item.lead.value ?? "",
    });
    setShowDialog(true);
  };

  const handleSubmit = () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      toast.error("Please enter a valid email address");
      return;
    }
    const sanitize = (v: string | undefined) =>
      v === "" || v === undefined ? undefined : v;
    const payload = {
      name: form.name.trim(),
      email: sanitize(form.email),
      phone: sanitize(form.phone),
      company: sanitize(form.company),
      source: sanitize(form.source),
      notes: sanitize(form.notes),
      value: sanitize(form.value),
      priority: form.priority as "low" | "medium" | "high",
    };
    if (editItem) {
      updateMutation.mutate({ id: editItem.lead.id, ...payload });
    } else {
      createMutation.mutate({ ...payload, assignedToId: user?.id });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Leads</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {filtered.length} leads assigned to you
            </p>
          </div>
          <div className="flex gap-2">
            {canCreate && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setImportOpen(true)}
              >
                <Upload size={14} className="mr-1.5" />
                Import
              </Button>
            )}
            {canCreate && (
              <Button size="sm" onClick={openCreate}>
                <Plus size={14} className="mr-1.5" />
                New Lead
              </Button>
            )}
          </div>
        </div>

        <div className="relative max-w-sm">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            placeholder="Search leads..."
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Target size={16} />
              Leads ({filtered.length})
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
                        Stage
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Priority
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Value
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      {canEdit && (
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Actions
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((item: any) => (
                      <tr
                        key={item.lead.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <button
                            className="text-left"
                            onClick={() =>
                              navigate(`/staff/leads/${item.lead.id}`)
                            }
                          >
                            <div className="font-medium text-foreground hover:text-primary cursor-pointer hover:underline underline-offset-2 transition-colors">
                              {item.lead.name}
                            </div>
                            {item.lead.email && (
                              <div className="text-xs text-muted-foreground">
                                {item.lead.email}
                              </div>
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {item.lead.company ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          {item.stage ? (
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-medium"
                              style={{
                                backgroundColor: `${item.stage.color}20`,
                                color: item.stage.color,
                              }}
                            >
                              {item.stage.name}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${priorityColors[item.lead.priority]}`}
                          >
                            {item.lead.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {item.lead.value
                            ? `$${Number(item.lead.value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              item.lead.status === "won"
                                ? "default"
                                : item.lead.status === "lost"
                                  ? "destructive"
                                  : "secondary"
                            }
                            className="text-xs capitalize"
                          >
                            {item.lead.status}
                          </Badge>
                        </td>
                        {canEdit && (
                          <td className="px-4 py-3">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0"
                              onClick={() => openEdit(item)}
                            >
                              <Edit2 size={13} />
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No leads found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editItem ? "Edit Lead" : "New Lead"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Name *</Label>
                  <Input
                    value={form.name}
                    onChange={e =>
                      setForm(f => ({ ...f, name: e.target.value }))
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
              </div>
              <div className="grid grid-cols-2 gap-3">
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
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Select
                    value={form.priority}
                    onValueChange={v =>
                      setForm(f => ({ ...f, priority: v as any }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Value ($)</Label>
                  <Input
                    type="number"
                    value={form.value}
                    onChange={e =>
                      setForm(f => ({ ...f, value: e.target.value }))
                    }
                  />
                </div>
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
              <Button variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={isPending}>
                {isPending && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                {editItem ? "Save" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <ImportLeadsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImportComplete={() => setImportOpen(false)}
      />
    </CRMLayout>
  );
}
