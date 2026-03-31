import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2, Plus, Edit, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";

const PRESET_COLORS = [
  "#6366f1",
  "#3b82f6",
  "#f59e0b",
  "#22c55e",
  "#ef4444",
  "#8b5cf6",
  "#f97316",
  "#06b6d4",
  "#ec4899",
];

export default function AdminLeadStages() {
  const { data: stages, isLoading, refetch } = trpc.leadStages.list.useQuery();
  const createMutation = trpc.leadStages.create.useMutation({
    onSuccess: () => {
      toast.success("Stage created");
      refetch();
      setShowCreate(false);
      setForm({ name: "", color: "#6366f1" });
    },
  });
  const updateMutation = trpc.leadStages.update.useMutation({
    onSuccess: () => {
      toast.success("Stage updated");
      refetch();
      setEditStage(null);
    },
  });
  const deleteMutation = trpc.leadStages.delete.useMutation({
    onSuccess: () => {
      toast.success("Stage deleted");
      refetch();
    },
  });

  const [showCreate, setShowCreate] = useState(false);
  const [editStage, setEditStage] = useState<any>(null);
  const [form, setForm] = useState({ name: "", color: "#6366f1" });
  const [selectedStageIds, setSelectedStageIds] = useState<Set<number>>(
    new Set()
  );
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const bulkDeleteMutation = trpc.leadStages.bulkDelete.useMutation({
    onSuccess: () => {
      toast.success("Stages deleted");
      refetch();
      setSelectedStageIds(new Set());
    },
  });

  const toggleStageSelection = (stageId: number) => {
    setSelectedStageIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(stageId)) newSet.delete(stageId);
      else newSet.add(stageId);
      return newSet;
    });
  };

  const toggleAllStages = () => {
    if (selectedStageIds.size === (stages as any[])?.length) {
      setSelectedStageIds(new Set());
    } else {
      setSelectedStageIds(
        new Set((stages as any[])?.map((s: any) => s.id) ?? [])
      );
    }
  };

  const handleBulkDelete = async () => {
    try {
      await bulkDeleteMutation.mutateAsync({
        stageIds: Array.from(selectedStageIds),
      });
      setBulkDeleteConfirm(false);
    } catch (error) {
      toast.error("Failed to delete stages");
    }
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Lead Pipeline Stages
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Customize your lead pipeline stages
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selectedStageIds.size > 0 && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setBulkDeleteConfirm(true)}
                className="gap-2"
              >
                <Trash2 size={14} />
                Delete {selectedStageIds.size}
              </Button>
            )}
            <Button onClick={() => setShowCreate(true)} size="sm">
              <Plus size={14} className="mr-1.5" />
              Add Stage
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Pipeline Stages ({(stages as any[])?.length ?? 0})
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
                      <th className="text-center px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={
                            selectedStageIds.size ===
                              (stages as any[])?.length &&
                            (stages as any[])?.length > 0
                          }
                          onChange={toggleAllStages}
                          className="w-4 h-4 rounded"
                        />
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide w-8"></th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Stage Name
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Color
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Position
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Default
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(stages as any[])?.map((stage: any) => (
                      <tr
                        key={stage.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="text-center px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedStageIds.has(stage.id)}
                            onChange={() => toggleStageSelection(stage.id)}
                            className="w-4 h-4 rounded"
                          />
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <GripVertical size={14} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full flex-shrink-0"
                              style={{ backgroundColor: stage.color }}
                            />
                            <span className="font-medium text-foreground">
                              {stage.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-5 h-5 rounded border border-border"
                              style={{ backgroundColor: stage.color }}
                            />
                            <code className="text-xs text-muted-foreground">
                              {stage.color}
                            </code>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {stage.position}
                        </td>
                        <td className="px-4 py-3">
                          {stage.isDefault && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                              Default
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              onClick={() => {
                                setEditStage(stage);
                                setForm({
                                  name: stage.name,
                                  color: stage.color,
                                });
                              }}
                            >
                              <Edit size={13} />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-red-500 hover:text-red-600 hover:bg-red-50"
                              onClick={() => {
                                if (confirm("Delete this stage?"))
                                  deleteMutation.mutate({ id: stage.id });
                              }}
                            >
                              <Trash2 size={13} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!stages || (stages as any[]).length === 0) && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-muted-foreground"
                        >
                          No stages defined
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Delete Confirmation Dialog */}
        <Dialog open={bulkDeleteConfirm} onOpenChange={setBulkDeleteConfirm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Delete {selectedStageIds.size} Stage(s)?
              </DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              This action cannot be undone. All selected stages will be
              permanently deleted.
            </p>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setBulkDeleteConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleBulkDelete}
                disabled={bulkDeleteMutation.isPending}
              >
                {bulkDeleteMutation.isPending ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create/Edit Dialog */}
        <Dialog
          open={showCreate || !!editStage}
          onOpenChange={() => {
            setShowCreate(false);
            setEditStage(null);
            setForm({ name: "", color: "#6366f1" });
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editStage ? "Edit Stage" : "Create Stage"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Stage Name</Label>
                <Input
                  placeholder="e.g. Qualified, Proposal Sent..."
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={form.color}
                    onChange={e =>
                      setForm(f => ({ ...f, color: e.target.value }))
                    }
                    className="w-10 h-9 rounded border border-border cursor-pointer"
                  />
                  <Input
                    value={form.color}
                    onChange={e =>
                      setForm(f => ({ ...f, color: e.target.value }))
                    }
                    className="font-mono text-sm"
                  />
                </div>
                <div className="flex gap-2 flex-wrap mt-2">
                  {PRESET_COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => setForm(f => ({ ...f, color: c }))}
                      className={`w-6 h-6 rounded-full border-2 transition-all ${form.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-muted/40 rounded-lg">
                <span className="text-sm text-muted-foreground">Preview:</span>
                <span
                  className="text-xs font-medium px-2.5 py-1 rounded-full"
                  style={{
                    backgroundColor: `${form.color}20`,
                    color: form.color,
                  }}
                >
                  {form.name || "Stage Name"}
                </span>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowCreate(false);
                  setEditStage(null);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!form.name.trim()) {
                    toast.error("Stage name is required");
                    return;
                  }
                  if (editStage)
                    updateMutation.mutate({ id: editStage.id, ...form });
                  else
                    createMutation.mutate({
                      ...form,
                      position: ((stages as any[])?.length ?? 0) + 1,
                    });
                }}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                {editStage ? "Save Changes" : "Create Stage"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
