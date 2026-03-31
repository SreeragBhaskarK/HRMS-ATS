import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

interface EditTemplateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: {
    id: number;
    name: string;
    description?: string;
    data: {
      categories: Array<{ name: string; position: number }>;
      statuses: Array<{
        categoryName: string;
        name: string;
        color: string;
        position: number;
      }>;
      backoutReasons: Array<{ name: string; position: number }>;
    };
  };
  onSuccess?: () => void;
}

interface Category {
  name: string;
  position: number;
}

interface Status {
  categoryName: string;
  name: string;
  color: string;
  position: number;
}

interface BackoutReason {
  name: string;
  position: number;
}

export function EditTemplateModal({
  open,
  onOpenChange,
  template,
  onSuccess,
}: EditTemplateModalProps) {
  const [templateName, setTemplateName] = useState("");
  const [description, setDescription] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [reasons, setReasons] = useState<BackoutReason[]>([]);

  const updateTemplateMutation = trpc.workflow.updateTemplate.useMutation();
  const deleteTemplateMutation = trpc.workflow.deleteTemplate.useMutation();

  useEffect(() => {
    if (template && open) {
      setTemplateName(template.name);
      setDescription(template.description || "");
      setCategories(template.data.categories);
      setStatuses(template.data.statuses);
      setReasons(template.data.backoutReasons);
    }
  }, [template, open]);

  const handleAddCategory = () => {
    setCategories([
      ...categories,
      {
        name: `Category ${categories.length + 1}`,
        position: categories.length + 1,
      },
    ]);
  };

  const handleRemoveCategory = (index: number) => {
    setCategories(categories.filter((_, i) => i !== index));
  };

  const handleUpdateCategory = (index: number, name: string) => {
    const updated = [...categories];
    updated[index].name = name;
    setCategories(updated);
  };

  const handleAddStatus = () => {
    const categoryName = categories[0]?.name || "Pipeline";
    setStatuses([
      ...statuses,
      {
        categoryName,
        name: `Status ${statuses.length + 1}`,
        color: "#3b82f6",
        position: statuses.length + 1,
      },
    ]);
  };

  const handleRemoveStatus = (index: number) => {
    setStatuses(statuses.filter((_, i) => i !== index));
  };

  const handleUpdateStatus = (index: number, field: string, value: string) => {
    const updated = [...statuses];
    (updated[index] as any)[field] = value;
    setStatuses(updated);
  };

  const handleAddReason = () => {
    setReasons([
      ...reasons,
      { name: `Reason ${reasons.length + 1}`, position: reasons.length + 1 },
    ]);
  };

  const handleRemoveReason = (index: number) => {
    setReasons(reasons.filter((_, i) => i !== index));
  };

  const handleUpdateReason = (index: number, name: string) => {
    const updated = [...reasons];
    updated[index].name = name;
    setReasons(updated);
  };

  const handleUpdateTemplate = async () => {
    if (!template) return;

    if (!templateName.trim()) {
      toast.error("Template name is required");
      return;
    }

    if (
      categories.length === 0 ||
      statuses.length === 0 ||
      reasons.length === 0
    ) {
      toast.error(
        "Template must have at least one category, status, and reason"
      );
      return;
    }

    try {
      await updateTemplateMutation.mutateAsync({
        templateId: template.id,
        name: templateName,
        description,
        data: {
          categories,
          statuses,
          backoutReasons: reasons,
        },
      });

      toast.success("Template updated successfully");

      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || "Failed to update template");
    }
  };

  const handleDeleteTemplate = async () => {
    if (!template) return;

    if (
      !confirm(
        "Are you sure you want to delete this template? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      await deleteTemplateMutation.mutateAsync({
        templateId: template.id,
      });

      toast.success("Template deleted successfully");

      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete template");
    }
  };

  if (!template) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Template: {template.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Template Info */}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Template Name *</label>
              <Input
                placeholder="e.g., My Custom Workflow"
                value={templateName}
                onChange={e => setTemplateName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea
                placeholder="Describe this template..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="mt-1"
                rows={2}
              />
            </div>
          </div>

          {/* Categories */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium">Categories</label>
              <Button
                size="sm"
                variant="outline"
                onClick={handleAddCategory}
                className="gap-1"
              >
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {categories.map((cat, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={cat.name}
                    onChange={e => handleUpdateCategory(idx, e.target.value)}
                    placeholder="Category name"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRemoveCategory(idx)}
                    disabled={categories.length === 1}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Statuses */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium">Statuses</label>
              <Button
                size="sm"
                variant="outline"
                onClick={handleAddStatus}
                className="gap-1"
              >
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {statuses.map((status, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    value={status.categoryName}
                    onChange={e =>
                      handleUpdateStatus(idx, "categoryName", e.target.value)
                    }
                    className="px-3 py-2 border rounded-md text-sm"
                  >
                    {categories.map(cat => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <Input
                    value={status.name}
                    onChange={e =>
                      handleUpdateStatus(idx, "name", e.target.value)
                    }
                    placeholder="Status name"
                  />
                  <input
                    type="color"
                    value={status.color}
                    onChange={e =>
                      handleUpdateStatus(idx, "color", e.target.value)
                    }
                    className="w-10 h-10 border rounded"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRemoveStatus(idx)}
                    disabled={statuses.length === 1}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Backout Reasons */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium">Backout Reasons</label>
              <Button
                size="sm"
                variant="outline"
                onClick={handleAddReason}
                className="gap-1"
              >
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {reasons.map((reason, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={reason.name}
                    onChange={e => handleUpdateReason(idx, e.target.value)}
                    placeholder="Reason name"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRemoveReason(idx)}
                    disabled={reasons.length === 1}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 justify-between">
            <Button
              variant="destructive"
              onClick={handleDeleteTemplate}
              disabled={deleteTemplateMutation.isPending}
            >
              {deleteTemplateMutation.isPending
                ? "Deleting..."
                : "Delete Template"}
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleUpdateTemplate}
                disabled={updateTemplateMutation.isPending}
              >
                {updateTemplateMutation.isPending
                  ? "Updating..."
                  : "Update Template"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
