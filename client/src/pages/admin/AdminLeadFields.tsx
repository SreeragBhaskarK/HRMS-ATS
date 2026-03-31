import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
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
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  Type,
  Hash,
  Calendar,
  List,
  FileUp,
  AlignLeft,
  Eye,
  EyeOff,
} from "lucide-react";

const fieldTypeIcons: Record<string, React.ReactNode> = {
  text: <Type size={14} />,
  number: <Hash size={14} />,
  date: <Calendar size={14} />,
  dropdown: <List size={14} />,
  file: <FileUp size={14} />,
  textarea: <AlignLeft size={14} />,
};

const fieldTypeLabels: Record<string, string> = {
  text: "Text",
  number: "Number",
  date: "Date",
  dropdown: "Dropdown",
  file: "File Upload",
  textarea: "Long Text",
};

type FieldType = "text" | "number" | "date" | "dropdown" | "file" | "textarea";

type FieldForm = {
  name: string;
  label: string;
  fieldType: FieldType;
  options: string;
  isRequired: boolean;
  sortOrder: number;
};

const emptyForm: FieldForm = {
  name: "",
  label: "",
  fieldType: "text",
  options: "",
  isRequired: false,
  sortOrder: 0,
};

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export default function AdminLeadFields() {
  const [showDialog, setShowDialog] = useState(false);
  const [editingField, setEditingField] = useState<any | null>(null);
  const [form, setForm] = useState<FieldForm>(emptyForm);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const utils = trpc.useUtils();
  const { data: fields, isLoading } = trpc.leadFields.list.useQuery({
    activeOnly: false,
  });

  const createMutation = trpc.leadFields.create.useMutation({
    onSuccess: () => {
      toast.success("Custom field created");
      utils.leadFields.list.invalidate();
      setShowDialog(false);
      setForm(emptyForm);
    },
    onError: e => toast.error(e.message),
  });

  const updateMutation = trpc.leadFields.update.useMutation({
    onSuccess: () => {
      toast.success("Field updated");
      utils.leadFields.list.invalidate();
      setShowDialog(false);
      setEditingField(null);
    },
    onError: e => toast.error(e.message),
  });

  const deleteMutation = trpc.leadFields.delete.useMutation({
    onSuccess: () => {
      toast.success("Field deleted");
      utils.leadFields.list.invalidate();
      setDeleteConfirm(null);
    },
    onError: e => toast.error(e.message),
  });

  const toggleActiveMutation = trpc.leadFields.update.useMutation({
    onSuccess: () => {
      utils.leadFields.list.invalidate();
    },
    onError: e => toast.error(e.message),
  });

  const openCreate = () => {
    setEditingField(null);
    setForm(emptyForm);
    setShowDialog(true);
  };
  const openEdit = (field: any) => {
    setEditingField(field);
    setForm({
      name: field.name,
      label: field.label,
      fieldType: field.fieldType as FieldType,
      options: Array.isArray(field.options) ? field.options.join(", ") : "",
      isRequired: field.isRequired,
      sortOrder: field.sortOrder,
    });
    setShowDialog(true);
  };

  const handleLabelChange = (label: string) => {
    setForm(f => ({
      ...f,
      label,
      name: editingField ? f.name : slugify(label),
    }));
  };

  const handleSubmit = () => {
    if (!form.label.trim()) return toast.error("Label is required");
    if (!form.name.trim()) return toast.error("Field name is required");
    const optionsArr =
      form.fieldType === "dropdown"
        ? form.options
            .split(",")
            .map(s => s.trim())
            .filter(Boolean)
        : undefined;
    if (editingField) {
      updateMutation.mutate({
        id: editingField.id,
        label: form.label,
        fieldType: form.fieldType,
        options: optionsArr,
        isRequired: form.isRequired,
        sortOrder: form.sortOrder,
      });
    } else {
      createMutation.mutate({
        name: form.name,
        label: form.label,
        fieldType: form.fieldType,
        options: optionsArr,
        isRequired: form.isRequired,
        sortOrder: form.sortOrder,
      });
    }
  };

  const fieldList = (fields as any[]) ?? [];

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Lead Custom Fields
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Define custom fields that appear on lead creation, edit, and
              detail pages
            </p>
          </div>
          <Button onClick={openCreate} className="gap-2">
            <Plus size={16} /> Add Field
          </Button>
        </div>

        {/* Info Banner */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800">
          <strong>How it works:</strong> Custom fields you define here will
          automatically appear in the lead creation form, edit form, and lead
          detail view. Supported types: Text, Number, Date, Dropdown (with
          options), Long Text, and File Upload.
        </div>

        {/* Fields Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Custom Fields ({fieldList.length})
            </CardTitle>
            <CardDescription>
              Fields are shown in leads forms ordered by Sort Order (ascending)
            </CardDescription>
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
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide w-8"></th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Label
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Field Name
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Type
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Options
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Required
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Sort
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Active
                      </th>
                      <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {fieldList.map((field: any) => (
                      <tr
                        key={field.id}
                        className={`hover:bg-muted/30 transition-colors ${!field.isActive ? "opacity-50" : ""}`}
                      >
                        <td className="px-4 py-3 text-muted-foreground/40">
                          <GripVertical size={14} />
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          {field.label}
                        </td>
                        <td className="px-4 py-3">
                          <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono text-muted-foreground">
                            {field.name}
                          </code>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            {fieldTypeIcons[field.fieldType]}
                            {fieldTypeLabels[field.fieldType]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {Array.isArray(field.options) &&
                          field.options.length > 0
                            ? field.options.slice(0, 3).join(", ") +
                              (field.options.length > 3
                                ? ` +${field.options.length - 3}`
                                : "")
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-medium ${field.isRequired ? "text-orange-600" : "text-muted-foreground"}`}
                          >
                            {field.isRequired ? "Yes" : "No"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {field.sortOrder}
                        </td>
                        <td className="px-4 py-3">
                          <Switch
                            checked={field.isActive}
                            onCheckedChange={checked =>
                              toggleActiveMutation.mutate({
                                id: field.id,
                                isActive: checked,
                              })
                            }
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEdit(field)}
                            >
                              <Pencil size={13} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteConfirm(field.id)}
                            >
                              <Trash2 size={13} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {fieldList.length === 0 && (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-4 py-12 text-center text-muted-foreground"
                        >
                          <Type size={32} className="mx-auto mb-2 opacity-30" />
                          <p className="mb-3">No custom fields defined yet</p>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={openCreate}
                          >
                            <Plus size={14} className="mr-1.5" />
                            Add First Field
                          </Button>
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
        <Dialog
          open={showDialog}
          onOpenChange={open => {
            setShowDialog(open);
            if (!open) setEditingField(null);
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingField ? "Edit Custom Field" : "Add Custom Field"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>
                  Field Label <span className="text-destructive">*</span>
                </Label>
                <Input
                  placeholder="e.g. Budget Range"
                  value={form.label}
                  onChange={e => handleLabelChange(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  This is what users see in the form
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>
                  Field Name (internal key){" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  placeholder="e.g. budget_range"
                  value={form.name}
                  onChange={e =>
                    setForm(f => ({ ...f, name: slugify(e.target.value) }))
                  }
                  disabled={!!editingField}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Auto-generated from label. Cannot be changed after creation.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>
                  Field Type <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.fieldType}
                  onValueChange={v =>
                    setForm(f => ({ ...f, fieldType: v as FieldType }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text (single line)</SelectItem>
                    <SelectItem value="textarea">
                      Long Text (multi-line)
                    </SelectItem>
                    <SelectItem value="number">Number</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                    <SelectItem value="dropdown">
                      Dropdown (select from options)
                    </SelectItem>
                    <SelectItem value="file">File Upload</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.fieldType === "dropdown" && (
                <div className="space-y-1.5">
                  <Label>
                    Dropdown Options <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    placeholder="Option 1, Option 2, Option 3"
                    value={form.options}
                    onChange={e =>
                      setForm(f => ({ ...f, options: e.target.value }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Separate options with commas
                  </p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Sort Order</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.sortOrder}
                    onChange={e =>
                      setForm(f => ({
                        ...f,
                        sortOrder: parseInt(e.target.value) || 0,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center gap-3 pt-6">
                  <Switch
                    checked={form.isRequired}
                    onCheckedChange={checked =>
                      setForm(f => ({ ...f, isRequired: checked }))
                    }
                  />
                  <Label className="cursor-pointer">Required field</Label>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                {editingField ? "Save Changes" : "Create Field"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <Dialog
          open={deleteConfirm !== null}
          onOpenChange={() => setDeleteConfirm(null)}
        >
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Delete Custom Field</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              This will permanently delete the field and all its values stored
              on leads. This action cannot be undone.
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() =>
                  deleteConfirm !== null &&
                  deleteMutation.mutate({ id: deleteConfirm })
                }
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && (
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                )}
                Delete Field
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
