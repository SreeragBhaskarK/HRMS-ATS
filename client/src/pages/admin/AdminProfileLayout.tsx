import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GripVertical,
  Lock,
  Plus,
  Save,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────
type FieldItem = {
  id: number;
  sectionId: number;
  fieldKey: string | null;
  customFieldId: number | null;
  label: string;
  sortOrder: number;
  isRequired: boolean;
  isVisible: boolean;
  isLocked: boolean;
  customFieldDef?: { id: number; label: string; fieldType: string } | null;
};

type SectionItem = {
  id: number;
  name: string;
  sortOrder: number;
  isSystem: boolean;
  isActive: boolean;
  visibleToRoles: string[];
  fields: FieldItem[];
};

const ALL_ROLES = ["admin", "staff", "trainer", "customer"];

// System field keys that map to built-in lead columns
const SYSTEM_FIELD_OPTIONS = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email Address" },
  { key: "phone", label: "Phone" },
  { key: "value", label: "Lead Value" },
  { key: "company", label: "Company" },
  { key: "address", label: "Address" },
  { key: "city", label: "City" },
  { key: "website", label: "Website" },
  { key: "status", label: "Status" },
  { key: "source", label: "Source" },
  { key: "priority", label: "Priority" },
  { key: "assignee", label: "Assigned To" },
  { key: "tags", label: "Tags" },
  { key: "createdAt", label: "Created Date" },
  { key: "updatedAt", label: "Last Updated" },
];

// ─── Sortable Field Row ───────────────────────────────────────────────────────
function SortableFieldRow({
  field,
  onToggleVisible,
  onToggleRequired,
  onDelete,
  onLabelChange,
}: {
  field: FieldItem;
  onToggleVisible: (id: number) => void;
  onToggleRequired: (id: number) => void;
  onDelete: (id: number) => void;
  onLabelChange: (id: number, label: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `field-${field.id}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const [editing, setEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(field.label);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 p-2 rounded-lg border bg-white hover:bg-gray-50 group"
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 flex-shrink-0"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      {editing ? (
        <Input
          value={editLabel}
          onChange={e => setEditLabel(e.target.value)}
          onBlur={() => {
            onLabelChange(field.id, editLabel);
            setEditing(false);
          }}
          onKeyDown={e => {
            if (e.key === "Enter") {
              onLabelChange(field.id, editLabel);
              setEditing(false);
            }
          }}
          className="h-7 text-sm flex-1"
          autoFocus
        />
      ) : (
        <span
          className="flex-1 text-sm font-medium cursor-pointer hover:text-green-600"
          onClick={() => setEditing(true)}
        >
          {field.label}
          {field.fieldKey && (
            <span className="ml-1 text-xs text-gray-400">
              ({field.fieldKey})
            </span>
          )}
          {field.customFieldDef && (
            <span className="ml-1 text-xs text-gray-400">
              ({field.customFieldDef.fieldType})
            </span>
          )}
        </span>
      )}

      <div className="flex items-center gap-1 flex-shrink-0">
        {field.isLocked && <Lock className="w-3 h-3 text-amber-500" />}
        <button
          onClick={() => onToggleRequired(field.id)}
          className={`text-xs px-1.5 py-0.5 rounded border ${field.isRequired ? "bg-red-50 border-red-200 text-red-600" : "bg-gray-50 border-gray-200 text-gray-400"}`}
          title="Toggle required"
        >
          {field.isRequired ? "Required" : "Optional"}
        </button>
        <button
          onClick={() => onToggleVisible(field.id)}
          className="text-gray-400 hover:text-gray-600"
          title={field.isVisible ? "Hide field" : "Show field"}
        >
          {field.isVisible ? (
            <Eye className="w-4 h-4" />
          ) : (
            <EyeOff className="w-4 h-4 text-gray-300" />
          )}
        </button>
        {!field.isLocked && (
          <button
            onClick={() => onDelete(field.id)}
            className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Remove field"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Sortable Section Card ────────────────────────────────────────────────────
function SortableSectionCard({
  section,
  onRename,
  onToggleActive,
  onDelete,
  onToggleRole,
  onToggleFieldVisible,
  onToggleFieldRequired,
  onDeleteField,
  onFieldLabelChange,
  onAddField,
  customFields,
}: {
  section: SectionItem;
  onRename: (id: number, name: string) => void;
  onToggleActive: (id: number) => void;
  onDelete: (id: number) => void;
  onToggleRole: (id: number, role: string) => void;
  onToggleFieldVisible: (fieldId: number) => void;
  onToggleFieldRequired: (fieldId: number) => void;
  onDeleteField: (fieldId: number) => void;
  onFieldLabelChange: (fieldId: number, label: string) => void;
  onAddField: (
    sectionId: number,
    fieldKey: string | null,
    customFieldId: number | null,
    label: string
  ) => void;
  customFields: Array<{ id: number; label: string; fieldType: string }>;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `section-${section.id}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState(section.name);
  const [collapsed, setCollapsed] = useState(false);
  const [showAddField, setShowAddField] = useState(false);
  const [addFieldType, setAddFieldType] = useState<"system" | "custom">(
    "system"
  );
  const [selectedSystemKey, setSelectedSystemKey] = useState("");
  const [selectedCustomId, setSelectedCustomId] = useState("");
  const [customLabel, setCustomLabel] = useState("");

  const visibleFields = section.fields.filter(f => f.isVisible !== false);

  const handleAddField = () => {
    if (addFieldType === "system" && selectedSystemKey) {
      const opt = SYSTEM_FIELD_OPTIONS.find(o => o.key === selectedSystemKey);
      onAddField(
        section.id,
        selectedSystemKey,
        null,
        customLabel || opt?.label || selectedSystemKey
      );
    } else if (addFieldType === "custom" && selectedCustomId) {
      const cf = customFields.find(c => c.id === parseInt(selectedCustomId));
      onAddField(
        section.id,
        null,
        parseInt(selectedCustomId),
        customLabel || cf?.label || "Custom Field"
      );
    }
    setShowAddField(false);
    setSelectedSystemKey("");
    setSelectedCustomId("");
    setCustomLabel("");
  };

  return (
    <div ref={setNodeRef} style={style} className="mb-4">
      <Card
        className={`border-2 ${section.isActive ? "border-gray-200" : "border-dashed border-gray-300 opacity-60"}`}
      >
        <CardHeader className="pb-2 pt-3 px-4">
          <div className="flex items-center gap-2">
            <button
              {...attributes}
              {...listeners}
              className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600"
            >
              <GripVertical className="w-5 h-5" />
            </button>

            {editingName ? (
              <Input
                value={nameValue}
                onChange={e => setNameValue(e.target.value)}
                onBlur={() => {
                  onRename(section.id, nameValue);
                  setEditingName(false);
                }}
                onKeyDown={e => {
                  if (e.key === "Enter") {
                    onRename(section.id, nameValue);
                    setEditingName(false);
                  }
                }}
                className="h-7 text-sm font-semibold flex-1"
                autoFocus
              />
            ) : (
              <CardTitle
                className="text-sm font-semibold flex-1 cursor-pointer hover:text-green-600"
                onClick={() => setEditingName(true)}
              >
                {section.name}
                {section.isSystem && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    System
                  </Badge>
                )}
              </CardTitle>
            )}

            <div className="flex items-center gap-1 ml-auto">
              <Switch
                checked={section.isActive}
                onCheckedChange={() => onToggleActive(section.id)}
                className="scale-75"
              />
              <button
                onClick={() => setCollapsed(!collapsed)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                {collapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
              {!section.isSystem && (
                <button
                  onClick={() => onDelete(section.id)}
                  className="text-gray-300 hover:text-red-500 p-1"
                  title="Delete section"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Role visibility */}
          {!collapsed && (
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="text-xs text-gray-500">Visible to:</span>
              {ALL_ROLES.map(role => (
                <button
                  key={role}
                  onClick={() => onToggleRole(section.id, role)}
                  className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
                    section.visibleToRoles.includes(role)
                      ? "bg-green-100 border-green-300 text-green-700"
                      : "bg-gray-50 border-gray-200 text-gray-400"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          )}
        </CardHeader>

        {!collapsed && (
          <CardContent className="pt-0 px-4 pb-3">
            <SortableContext
              items={section.fields.map(f => `field-${f.id}`)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-1.5 mb-2">
                {section.fields.map(field => (
                  <SortableFieldRow
                    key={field.id}
                    field={field}
                    onToggleVisible={onToggleFieldVisible}
                    onToggleRequired={onToggleFieldRequired}
                    onDelete={onDeleteField}
                    onLabelChange={onFieldLabelChange}
                  />
                ))}
                {section.fields.length === 0 && (
                  <div className="text-center py-4 text-sm text-gray-400 border-2 border-dashed rounded-lg">
                    No fields in this section. Add one below.
                  </div>
                )}
              </div>
            </SortableContext>

            {/* Add field */}
            {showAddField ? (
              <div className="border rounded-lg p-3 bg-gray-50 space-y-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => setAddFieldType("system")}
                    className={`text-xs px-3 py-1 rounded-full border ${addFieldType === "system" ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-600 border-gray-300"}`}
                  >
                    System Field
                  </button>
                  <button
                    onClick={() => setAddFieldType("custom")}
                    className={`text-xs px-3 py-1 rounded-full border ${addFieldType === "custom" ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-600 border-gray-300"}`}
                  >
                    Custom Field
                  </button>
                </div>
                {addFieldType === "system" ? (
                  <Select
                    value={selectedSystemKey}
                    onValueChange={setSelectedSystemKey}
                  >
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="Select system field..." />
                    </SelectTrigger>
                    <SelectContent>
                      {SYSTEM_FIELD_OPTIONS.map(o => (
                        <SelectItem key={o.key} value={o.key}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Select
                    value={selectedCustomId}
                    onValueChange={setSelectedCustomId}
                  >
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="Select custom field..." />
                    </SelectTrigger>
                    <SelectContent>
                      {customFields.map(cf => (
                        <SelectItem key={cf.id} value={String(cf.id)}>
                          {cf.label} ({cf.fieldType})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Input
                  placeholder="Display label (optional)"
                  value={customLabel}
                  onChange={e => setCustomLabel(e.target.value)}
                  className="h-8 text-sm"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleAddField}
                  >
                    Add Field
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={() => setShowAddField(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="w-full h-7 text-xs text-gray-500 border border-dashed"
                onClick={() => setShowAddField(true)}
              >
                <Plus className="w-3 h-3 mr-1" /> Add Field
              </Button>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminProfileLayout() {
  const { data: rawSections, refetch } =
    trpc.profileLayout.getSections.useQuery();
  const createSection = trpc.profileLayout.createSection.useMutation({
    onSuccess: () => refetch(),
  });
  const updateSection = trpc.profileLayout.updateSection.useMutation();
  const deleteSection = trpc.profileLayout.deleteSection.useMutation({
    onSuccess: () => refetch(),
  });
  const addField = trpc.profileLayout.addField.useMutation({
    onSuccess: () => refetch(),
  });
  const updateField = trpc.profileLayout.updateField.useMutation();
  const deleteField = trpc.profileLayout.deleteField.useMutation({
    onSuccess: () => refetch(),
  });
  const saveLayout = trpc.profileLayout.saveLayout.useMutation({
    onSuccess: () => {
      toast.success("Layout saved!");
      refetch();
    },
  });
  const customFieldsQuery = trpc.leadFields.list.useQuery({ activeOnly: true });

  const [sections, setSections] = useState<SectionItem[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showNewSection, setShowNewSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState("");

  const sectionsKey = useMemo(
    () =>
      (rawSections ?? [])
        .map(s => `${s.id}:${s.name}:${s.sortOrder}`)
        .join(","),
    [rawSections]
  );

  useEffect(() => {
    if (rawSections) {
      setSections(rawSections as SectionItem[]);
      setIsDirty(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionsKey]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // ─── Section drag ───────────────────────────────────────────────────────────
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeStr = String(active.id);
    const overStr = String(over.id);

    // Moving a field between sections
    if (activeStr.startsWith("field-") && overStr.startsWith("section-")) {
      const fieldId = parseInt(activeStr.replace("field-", ""));
      const targetSectionId = parseInt(overStr.replace("section-", ""));
      setSections(prev => {
        const updated = prev.map(s => ({
          ...s,
          fields: s.fields.filter(f => f.id !== fieldId),
        }));
        const field = prev.flatMap(s => s.fields).find(f => f.id === fieldId);
        if (!field) return prev;
        return updated.map(s =>
          s.id === targetSectionId
            ? {
                ...s,
                fields: [...s.fields, { ...field, sectionId: targetSectionId }],
              }
            : s
        );
      });
      setIsDirty(true);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over || active.id === over.id) return;

    const activeStr = String(active.id);
    const overStr = String(over.id);

    if (activeStr.startsWith("section-") && overStr.startsWith("section-")) {
      const activeIdx = sections.findIndex(
        s => `section-${s.id}` === activeStr
      );
      const overIdx = sections.findIndex(s => `section-${s.id}` === overStr);
      if (activeIdx !== -1 && overIdx !== -1) {
        setSections(prev =>
          arrayMove(prev, activeIdx, overIdx).map((s, i) => ({
            ...s,
            sortOrder: i + 1,
          }))
        );
        setIsDirty(true);
      }
    } else if (activeStr.startsWith("field-") && overStr.startsWith("field-")) {
      const fieldId = parseInt(activeStr.replace("field-", ""));
      const overId = parseInt(overStr.replace("field-", ""));
      setSections(prev =>
        prev.map(s => {
          const activeIdx = s.fields.findIndex(f => f.id === fieldId);
          const overIdx = s.fields.findIndex(f => f.id === overId);
          if (activeIdx === -1 || overIdx === -1) return s;
          return {
            ...s,
            fields: arrayMove(s.fields, activeIdx, overIdx).map((f, i) => ({
              ...f,
              sortOrder: i + 1,
            })),
          };
        })
      );
      setIsDirty(true);
    }
  };

  // ─── Section mutations ──────────────────────────────────────────────────────
  const handleRename = (id: number, name: string) => {
    setSections(prev => prev.map(s => (s.id === id ? { ...s, name } : s)));
    setIsDirty(true);
  };

  const handleToggleActive = (id: number) => {
    setSections(prev =>
      prev.map(s => (s.id === id ? { ...s, isActive: !s.isActive } : s))
    );
    setIsDirty(true);
  };

  const handleDeleteSection = async (id: number) => {
    try {
      await deleteSection.mutateAsync({ id });
      toast.success("Section deleted");
    } catch (e: any) {
      toast.error(e.message || "Cannot delete section");
    }
  };

  const handleToggleRole = (id: number, role: string) => {
    setSections(prev =>
      prev.map(s => {
        if (s.id !== id) return s;
        const roles = s.visibleToRoles.includes(role)
          ? s.visibleToRoles.filter(r => r !== role)
          : [...s.visibleToRoles, role];
        return { ...s, visibleToRoles: roles };
      })
    );
    setIsDirty(true);
  };

  // ─── Field mutations ────────────────────────────────────────────────────────
  const handleToggleFieldVisible = (fieldId: number) => {
    setSections(prev =>
      prev.map(s => ({
        ...s,
        fields: s.fields.map(f =>
          f.id === fieldId ? { ...f, isVisible: !f.isVisible } : f
        ),
      }))
    );
    setIsDirty(true);
  };

  const handleToggleFieldRequired = (fieldId: number) => {
    setSections(prev =>
      prev.map(s => ({
        ...s,
        fields: s.fields.map(f =>
          f.id === fieldId ? { ...f, isRequired: !f.isRequired } : f
        ),
      }))
    );
    setIsDirty(true);
  };

  const handleDeleteField = async (fieldId: number) => {
    try {
      await deleteField.mutateAsync({ id: fieldId });
      toast.success("Field removed");
    } catch (e: any) {
      toast.error(e.message || "Cannot remove field");
    }
  };

  const handleFieldLabelChange = (fieldId: number, label: string) => {
    setSections(prev =>
      prev.map(s => ({
        ...s,
        fields: s.fields.map(f => (f.id === fieldId ? { ...f, label } : f)),
      }))
    );
    setIsDirty(true);
  };

  const handleAddField = async (
    sectionId: number,
    fieldKey: string | null,
    customFieldId: number | null,
    label: string
  ) => {
    try {
      await addField.mutateAsync({ sectionId, fieldKey, customFieldId, label });
      toast.success("Field added");
    } catch (e: any) {
      toast.error(e.message || "Failed to add field");
    }
  };

  // ─── Save layout ────────────────────────────────────────────────────────────
  const handleSave = async () => {
    try {
      await saveLayout.mutateAsync({
        sections: sections.map(s => ({
          id: s.id,
          name: s.name,
          sortOrder: s.sortOrder,
          isActive: s.isActive,
          visibleToRoles: s.visibleToRoles,
          fields: s.fields.map((f, i) => ({
            id: f.id,
            sortOrder: i + 1,
            sectionId: f.sectionId,
            label: f.label,
            isRequired: f.isRequired,
            isVisible: f.isVisible,
          })),
        })),
      });
      setIsDirty(false);
    } catch (e: any) {
      toast.error(e.message || "Failed to save layout");
    }
  };

  const handleCreateSection = async () => {
    if (!newSectionName.trim()) return;
    try {
      await createSection.mutateAsync({ name: newSectionName.trim() });
      toast.success("Section created");
      setNewSectionName("");
      setShowNewSection(false);
    } catch (e: any) {
      toast.error(e.message || "Failed to create section");
    }
  };

  const customFields = (customFieldsQuery.data ?? []) as Array<{
    id: number;
    label: string;
    fieldType: string;
  }>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Settings className="w-6 h-6" />
            Profile Layout Builder
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Drag sections and fields to reorder. Click names to rename. Toggle
            visibility and required status per field.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowNewSection(true)}
          >
            <Plus className="w-4 h-4 mr-1" /> Add Section
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={!isDirty || saveLayout.isPending}
            className={isDirty ? "bg-green-600 hover:bg-green-700" : ""}
          >
            <Save className="w-4 h-4 mr-1" />
            {saveLayout.isPending
              ? "Saving..."
              : isDirty
                ? "Save Changes"
                : "Saved"}
          </Button>
        </div>
      </div>

      {isDirty && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          You have unsaved changes. Click "Save Changes" to apply them to the
          Lead Detail view.
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <GripVertical className="w-3 h-3" /> Drag to reorder
        </span>
        <span className="flex items-center gap-1">
          <Eye className="w-3 h-3" /> Toggle visibility
        </span>
        <span className="flex items-center gap-1">
          <Lock className="w-3 h-3 text-amber-500" /> Locked (cannot delete)
        </span>
        <span className="flex items-center gap-1">
          <Badge variant="outline" className="text-xs">
            System
          </Badge>{" "}
          System section (rename only)
        </span>
      </div>

      {/* DnD Context */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sections.map(s => `section-${s.id}`)}
          strategy={verticalListSortingStrategy}
        >
          {sections.map(section => (
            <SortableSectionCard
              key={section.id}
              section={section}
              onRename={handleRename}
              onToggleActive={handleToggleActive}
              onDelete={handleDeleteSection}
              onToggleRole={handleToggleRole}
              onToggleFieldVisible={handleToggleFieldVisible}
              onToggleFieldRequired={handleToggleFieldRequired}
              onDeleteField={handleDeleteField}
              onFieldLabelChange={handleFieldLabelChange}
              onAddField={handleAddField}
              customFields={customFields}
            />
          ))}
        </SortableContext>

        <DragOverlay>
          {activeId && (
            <div className="p-3 bg-white border-2 border-green-400 rounded-lg shadow-lg text-sm font-medium text-gray-700 opacity-90">
              Moving item...
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {sections.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <Settings className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No sections yet. Click "Add Section" to get started.</p>
        </div>
      )}

      {/* New Section Dialog */}
      <Dialog
        open={showNewSection}
        onOpenChange={open => setShowNewSection(open)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add New Section</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-sm">Section Name</Label>
              <Input
                value={newSectionName}
                onChange={e => setNewSectionName(e.target.value)}
                placeholder="e.g. Professional Info"
                className="mt-1"
                onKeyDown={e => {
                  if (e.key === "Enter") handleCreateSection();
                }}
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowNewSection(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateSection}
              disabled={!newSectionName.trim() || createSection.isPending}
            >
              Create Section
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
