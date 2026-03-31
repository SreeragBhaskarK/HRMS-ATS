import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import React from "react";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Layers,
} from "lucide-react";

const ROLES = ["admin", "staff", "trainer", "customer"] as const;

type TabForm = {
  label: string;
  icon: string;
  visibleToRoles: string[];
  isActive: boolean;
};

const emptyForm: TabForm = {
  label: "",
  icon: "file",
  visibleToRoles: ["admin", "staff", "trainer"],
  isActive: true,
};

const ICON_OPTIONS = [
  { value: "user", label: "Profile" },
  { value: "file-text", label: "Document" },
  { value: "clipboard", label: "Clipboard" },
  { value: "check-square", label: "Tasks" },
  { value: "paperclip", label: "Attachments" },
  { value: "bell", label: "Reminders" },
  { value: "message-square", label: "Notes" },
  { value: "calendar", label: "Calendar" },
  { value: "dollar-sign", label: "Finance" },
  { value: "star", label: "Star" },
  { value: "settings", label: "Settings" },
];

export default function AdminLeadTabs() {
  const [showDialog, setShowDialog] = useState(false);
  const [editingTab, setEditingTab] = useState<any | null>(null);
  const [form, setForm] = useState<TabForm>(emptyForm);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const utils = trpc.useUtils();
  const { data: tabs = [], isLoading } = trpc.leadTabs.list.useQuery();
  const tabList = (tabs as any[]).sort((a, b) => a.order - b.order);

  const upsertMutation = trpc.leadTabs.upsert.useMutation({
    onSuccess: () => {
      toast.success(editingTab ? "Tab updated" : "Tab created");
      utils.leadTabs.list.invalidate();
      setShowDialog(false);
      setEditingTab(null);
      setForm(emptyForm);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = trpc.leadTabs.delete.useMutation({
    onSuccess: () => {
      toast.success("Tab deleted");
      utils.leadTabs.list.invalidate();
      setDeleteConfirm(null);
    },
    onError: e => toast.error(e.message),
  });

  const reorderMutation = trpc.leadTabs.reorder.useMutation({
    onSuccess: () => utils.leadTabs.list.invalidate(),
    onError: e => toast.error(e.message),
  });

  const openCreate = () => {
    setEditingTab(null);
    setForm(emptyForm);
    setShowDialog(true);
  };

  const openEdit = (tab: any) => {
    setEditingTab(tab);
    setForm({
      label: tab.label ?? tab.name ?? "",
      icon: tab.icon ?? "file",
      visibleToRoles: tab.visibleToRoles ?? ["admin", "staff", "trainer"],
      isActive: tab.isActive ?? true,
    });
    setShowDialog(true);
  };

  const handleSubmit = () => {
    if (!form.label.trim()) return toast.error("Tab name is required");
    upsertMutation.mutate({
      id: editingTab?.id,
      ...form,
      sortOrder: editingTab?.sortOrder ?? tabList.length + 1,
    });
  };

  const toggleRole = (role: string) => {
    setForm(f => ({
      ...f,
      visibleToRoles: f.visibleToRoles.includes(role)
        ? f.visibleToRoles.filter(r => r !== role)
        : [...f.visibleToRoles, role],
    }));
  };

  const moveTab = (id: number, direction: "up" | "down") => {
    const idx = tabList.findIndex((t: any) => t.id === id);
    if (direction === "up" && idx === 0) return;
    if (direction === "down" && idx === tabList.length - 1) return;
    const newList = [...tabList];
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    [newList[idx], newList[swapIdx]] = [newList[swapIdx], newList[idx]];
    const reorderPayload = newList.map((t: any, i: number) => ({
      id: t.id,
      sortOrder: i + 1,
    }));
    reorderMutation.mutate(reorderPayload);
  };

  const isPending = upsertMutation.isPending;

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Lead Profile Tabs
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Customize the tabs shown in each lead's profile. Control
              visibility per role and reorder tabs.
            </p>
          </div>
          <Button onClick={openCreate} className="gap-2">
            <Plus size={16} />
            Add Tab
          </Button>
        </div>

        {/* Preview */}
        <Card className="border-dashed border-2 border-primary/30 bg-primary/5">
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wide">
              Tab Preview (Lead Profile)
            </p>
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {tabList
                .filter((t: any) => t.isActive)
                .map((tab: any, i: number) => (
                  <div
                    key={tab.id}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap border transition-colors ${
                      i === 0
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-muted"
                    }`}
                  >
                    {tab.name}
                    {tab.isDefault && (
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1 py-0 h-4"
                      >
                        Default
                      </Badge>
                    )}
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Layers size={16} />
              Tabs ({tabList.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide w-10">
                        Order
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Tab Name
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Visible To
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Type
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
                    {tabList.map((tab: any, idx: number) => (
                      <tr
                        key={tab.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-0.5">
                            <button
                              onClick={() => moveTab(tab.id, "up")}
                              disabled={idx === 0}
                              className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronUp size={14} />
                            </button>
                            <span className="text-xs text-center text-muted-foreground">
                              {idx + 1}
                            </span>
                            <button
                              onClick={() => moveTab(tab.id, "down")}
                              disabled={idx === tabList.length - 1}
                              className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronDown size={14} />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <GripVertical
                              size={14}
                              className="text-muted-foreground"
                            />
                            <span className="font-medium text-foreground">
                              {tab.label}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {(tab.visibleToRoles ?? []).map((role: string) => (
                              <Badge
                                key={role}
                                variant="outline"
                                className="text-xs capitalize px-1.5 py-0"
                              >
                                {role}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className="text-xs">
                            Custom
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              tab.isActive
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {tab.isActive ? "Active" : "Hidden"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0"
                              onClick={() => openEdit(tab)}
                            >
                              <Pencil size={13} />
                            </Button>
                            {!tab.isDefault && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                onClick={() => setDeleteConfirm(tab.id)}
                              >
                                <Trash2 size={13} />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {tabList.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No tabs configured. Add your first tab.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create/Edit Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingTab ? "Edit Tab" : "Add New Tab"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Tab Name *</Label>
                <Input
                  value={form.label}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setForm(f => ({ ...f, label: e.target.value }))
                  }
                  placeholder="e.g. Contract, Proposals, Training Plan"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Icon</Label>
                <Select
                  value={form.icon}
                  onValueChange={(v: string) =>
                    setForm(f => ({ ...f, icon: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ICON_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Visible To Roles</Label>
                <p className="text-xs text-muted-foreground">
                  Select which roles can see this tab in lead profiles
                </p>
                <div className="flex flex-wrap gap-2">
                  {ROLES.map(role => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggleRole(role)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors capitalize ${
                        form.visibleToRoles.includes(role)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:border-primary"
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">Active</Label>
                  <p className="text-xs text-muted-foreground">
                    Show this tab in lead profiles
                  </p>
                </div>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))}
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
                {editingTab ? "Save Changes" : "Create Tab"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <Dialog
          open={!!deleteConfirm}
          onOpenChange={() => setDeleteConfirm(null)}
        >
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Delete Tab</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Are you sure you want to delete this tab? All data within this tab
              will be lost.
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() =>
                  deleteConfirm && deleteMutation.mutate({ id: deleteConfirm })
                }
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
