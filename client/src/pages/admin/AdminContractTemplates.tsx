import { useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  FileText,
  Copy,
  ChevronDown,
  ChevronRight,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Table,
  Heading1,
  Heading2,
  Heading3,
  Code,
  Minus,
} from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import UnderlineExt from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { Table as TableExt } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import Placeholder from "@tiptap/extension-placeholder";

// ─── Merge Field Definitions ──────────────────────────────────────────────────
const MERGE_FIELDS = [
  { key: "{{lead_name}}", label: "Lead Name" },
  { key: "{{email}}", label: "Email" },
  { key: "{{phone}}", label: "Phone" },
  { key: "{{company}}", label: "Company" },
  { key: "{{address}}", label: "Address" },
  { key: "{{source}}", label: "Lead Source" },
  { key: "{{stage}}", label: "Pipeline Stage" },
  { key: "{{value}}", label: "Lead Value" },
  { key: "{{today_date}}", label: "Today's Date" },
  { key: "{{assigned_to}}", label: "Assigned To" },
];

// ─── Tiptap Toolbar ───────────────────────────────────────────────────────────
function EditorToolbar({
  editor,
  onInsertMergeField,
}: {
  editor: any;
  onInsertMergeField: (key: string) => void;
}) {
  const [showMergeMenu, setShowMergeMenu] = useState(false);
  if (!editor) return null;

  const btn = (
    active: boolean,
    onClick: () => void,
    icon: React.ReactNode,
    title: string
  ) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`p-1.5 rounded text-sm transition-colors ${active ? "bg-gray-800 text-white" : "text-gray-600 hover:bg-gray-100"}`}
    >
      {icon}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-0.5 p-2 border-b bg-gray-50 rounded-t-md">
      {btn(
        editor.isActive("bold"),
        () => editor.chain().focus().toggleBold().run(),
        <Bold size={14} />,
        "Bold"
      )}
      {btn(
        editor.isActive("italic"),
        () => editor.chain().focus().toggleItalic().run(),
        <Italic size={14} />,
        "Italic"
      )}
      {btn(
        editor.isActive("underline"),
        () => editor.chain().focus().toggleUnderline().run(),
        <Underline size={14} />,
        "Underline"
      )}
      <div className="w-px h-5 bg-gray-300 mx-1" />
      {btn(
        editor.isActive("heading", { level: 1 }),
        () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
        <Heading1 size={14} />,
        "Heading 1"
      )}
      {btn(
        editor.isActive("heading", { level: 2 }),
        () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        <Heading2 size={14} />,
        "Heading 2"
      )}
      {btn(
        editor.isActive("heading", { level: 3 }),
        () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
        <Heading3 size={14} />,
        "Heading 3"
      )}
      <div className="w-px h-5 bg-gray-300 mx-1" />
      {btn(
        editor.isActive({ textAlign: "left" }),
        () => editor.chain().focus().setTextAlign("left").run(),
        <AlignLeft size={14} />,
        "Align Left"
      )}
      {btn(
        editor.isActive({ textAlign: "center" }),
        () => editor.chain().focus().setTextAlign("center").run(),
        <AlignCenter size={14} />,
        "Align Center"
      )}
      {btn(
        editor.isActive({ textAlign: "right" }),
        () => editor.chain().focus().setTextAlign("right").run(),
        <AlignRight size={14} />,
        "Align Right"
      )}
      <div className="w-px h-5 bg-gray-300 mx-1" />
      {btn(
        editor.isActive("bulletList"),
        () => editor.chain().focus().toggleBulletList().run(),
        <List size={14} />,
        "Bullet List"
      )}
      {btn(
        editor.isActive("orderedList"),
        () => editor.chain().focus().toggleOrderedList().run(),
        <ListOrdered size={14} />,
        "Ordered List"
      )}
      {btn(
        false,
        () => editor.chain().focus().setHorizontalRule().run(),
        <Minus size={14} />,
        "Horizontal Rule"
      )}
      <div className="w-px h-5 bg-gray-300 mx-1" />
      {btn(
        false,
        () =>
          editor
            .chain()
            .focus()
            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
            .run(),
        <Table size={14} />,
        "Insert Table"
      )}
      {btn(
        editor.isActive("codeBlock"),
        () => editor.chain().focus().toggleCodeBlock().run(),
        <Code size={14} />,
        "Code Block"
      )}
      <div className="w-px h-5 bg-gray-300 mx-1" />
      {/* Merge Fields Dropdown */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowMergeMenu(!showMergeMenu)}
          className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-indigo-50 text-indigo-700 rounded hover:bg-indigo-100 border border-indigo-200"
        >
          <span>{"{ }"}</span>
          <span>Merge Field</span>
          <ChevronDown size={12} />
        </button>
        {showMergeMenu && (
          <div className="absolute top-full left-0 mt-1 bg-white border rounded-md shadow-lg z-50 min-w-48">
            {MERGE_FIELDS.map(f => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  onInsertMergeField(f.key);
                  setShowMergeMenu(false);
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center justify-between"
              >
                <span className="text-gray-700">{f.label}</span>
                <span className="text-xs text-indigo-500 font-mono">
                  {f.key}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tiptap Editor Component ──────────────────────────────────────────────────
function RichTextEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      UnderlineExt,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TableExt.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder:
          "Write your contract content here. Use the Merge Field button to insert dynamic placeholders like {{lead_name}}...",
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  const insertMergeField = useCallback(
    (key: string) => {
      if (editor) {
        editor.chain().focus().insertContent(key).run();
      }
    },
    [editor]
  );

  return (
    <div className="border rounded-md overflow-hidden">
      <EditorToolbar editor={editor} onInsertMergeField={insertMergeField} />
      <EditorContent
        editor={editor}
        className="min-h-[320px] max-h-[500px] overflow-y-auto p-4 prose prose-sm max-w-none focus:outline-none [&_.ProseMirror]:outline-none [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-gray-400 [&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)] [&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left [&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none [&_.ProseMirror_table]:border-collapse [&_.ProseMirror_td]:border [&_.ProseMirror_td]:border-gray-300 [&_.ProseMirror_td]:p-2 [&_.ProseMirror_th]:border [&_.ProseMirror_th]:border-gray-300 [&_.ProseMirror_th]:p-2 [&_.ProseMirror_th]:bg-gray-50"
      />
    </div>
  );
}

// ─── Template Preview ─────────────────────────────────────────────────────────
function TemplatePreview({ content }: { content: string }) {
  // Replace merge fields with sample data for preview
  const sample: Record<string, string> = {
    "{{lead_name}}": "John Smith",
    "{{email}}": "john@example.com",
    "{{phone}}": "+1 (555) 000-1234",
    "{{company}}": "Acme Corp",
    "{{address}}": "123 Main St, New York, NY",
    "{{source}}": "Google",
    "{{stage}}": "Agreement Sent",
    "{{value}}": "$12,000.00",
    "{{today_date}}": new Date().toLocaleDateString(),
    "{{assigned_to}}": "Jane Doe",
  };
  let preview = content;
  for (const [key, val] of Object.entries(sample)) {
    preview = preview.replaceAll(
      key,
      `<mark class="bg-yellow-100 text-yellow-800 px-0.5 rounded">${val}</mark>`
    );
  }
  return (
    <div
      className="prose prose-sm max-w-none p-4 bg-white border rounded-md min-h-[200px] max-h-[500px] overflow-y-auto"
      dangerouslySetInnerHTML={{ __html: preview }}
    />
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminContractTemplates() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const { data: templates = [], refetch } =
    trpc.contractTemplates.list.useQuery();
  const createMutation = trpc.contractTemplates.create.useMutation({
    onSuccess: () => {
      toast.success("Template created");
      refetch();
      setShowEditor(false);
      resetForm();
    },
    onError: e => toast.error(e.message),
  });
  const updateMutation = trpc.contractTemplates.update.useMutation({
    onSuccess: () => {
      toast.success("Template updated");
      refetch();
      setShowEditor(false);
      setEditingId(null);
      resetForm();
    },
    onError: e => toast.error(e.message),
  });
  const deleteMutation = trpc.contractTemplates.delete.useMutation({
    onSuccess: () => {
      toast.success("Template deleted");
      refetch();
      setDeleteId(null);
    },
    onError: e => toast.error(e.message),
  });

  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setContent("");
  };

  const { data: editingTemplate } = trpc.contractTemplates.get.useQuery(
    { id: editingId! },
    { enabled: !!editingId }
  );
  const { data: previewTemplate } = trpc.contractTemplates.get.useQuery(
    { id: previewId! },
    { enabled: !!previewId }
  );

  const openCreate = () => {
    setEditingId(null);
    resetForm();
    setShowEditor(true);
  };

  const openEdit = (tpl: any) => {
    setEditingId(tpl.id);
    setTitle(tpl.title);
    setDescription(tpl.description || "");
    // Content loaded from editingTemplate query
    setShowEditor(true);
  };

  // When editingTemplate loads, populate content
  const editorContent =
    editingId && editingTemplate ? editingTemplate.content : content;

  const handleSave = () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!content.trim() || content === "<p></p>") {
      toast.error("Content is required");
      return;
    }
    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        title,
        description: description || undefined,
        content,
      });
    } else {
      createMutation.mutate({
        title,
        description: description || undefined,
        content,
      });
    }
  };

  const handleCopyContent = (tpl: any) => {
    navigator.clipboard
      .writeText(tpl.title)
      .then(() => toast.success("Template title copied"));
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Contract Templates
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Create reusable contract templates with merge fields that auto-fill
            with lead data.
          </p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate} className="flex items-center gap-2">
            <Plus size={16} />
            New Template
          </Button>
        )}
      </div>

      {/* Merge Fields Reference */}
      <div className="mb-6 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-semibold text-indigo-800">
            Available Merge Fields
          </span>
          <Badge variant="secondary" className="text-xs">
            Auto-filled with lead data
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {MERGE_FIELDS.map(f => (
            <code
              key={f.key}
              className="text-xs bg-white border border-indigo-200 text-indigo-700 px-2 py-0.5 rounded font-mono"
            >
              {f.key}
            </code>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      {templates.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText size={48} className="mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">No templates yet</p>
          <p className="text-sm">
            Create your first contract template to speed up contract creation.
          </p>
          {isAdmin && (
            <Button onClick={openCreate} className="mt-4" variant="outline">
              <Plus size={16} className="mr-2" />
              Create Template
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(templates as any[]).map(tpl => (
            <Card key={tpl.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base truncate">
                      {tpl.title}
                    </CardTitle>
                    {tpl.description && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {tpl.description}
                      </p>
                    )}
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">
                    {tpl.usageCount} use{tpl.usageCount !== 1 ? "s" : ""}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-gray-400 mb-3">
                  Updated {new Date(tpl.updatedAt).toLocaleDateString()}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPreviewId(tpl.id)}
                    className="flex-1 text-xs"
                  >
                    <Eye size={12} className="mr-1" />
                    Preview
                  </Button>
                  {isAdmin && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(tpl)}
                        className="text-xs"
                      >
                        <Pencil size={12} />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleteId(tpl.id)}
                        className="text-xs text-red-500 hover:text-red-600 hover:border-red-300"
                      >
                        <Trash2 size={12} />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog
        open={showEditor}
        onOpenChange={o => {
          if (!o) {
            setShowEditor(false);
            setEditingId(null);
            resetForm();
          }
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Template" : "Create Contract Template"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Template Title *
                </label>
                <Input
                  placeholder="e.g. Standard Service Agreement"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Description (optional)
                </label>
                <Input
                  placeholder="Brief description of this template"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Contract Content *
              </label>
              <RichTextEditor
                key={editingId ? `edit-${editingId}` : "new"}
                value={
                  editingId && editingTemplate ? editingTemplate.content : ""
                }
                onChange={setContent}
              />
              <p className="text-xs text-gray-400 mt-1">
                Use the Merge Field button in the toolbar to insert dynamic
                placeholders.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowEditor(false);
                setEditingId(null);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending
                ? "Saving..."
                : editingId
                  ? "Update Template"
                  : "Create Template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog
        open={!!previewId}
        onOpenChange={o => {
          if (!o) setPreviewId(null);
        }}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye size={18} />
              {previewTemplate?.title || "Preview"}
              <Badge variant="secondary" className="text-xs ml-2">
                Sample Data
              </Badge>
            </DialogTitle>
          </DialogHeader>
          {previewTemplate && (
            <div className="py-2">
              <p className="text-xs text-gray-500 mb-3">
                Merge fields are shown filled with sample data. In actual
                contracts, they will be replaced with the lead's real
                information.
              </p>
              <TemplatePreview content={previewTemplate.content} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewId(null)}>
              Close
            </Button>
            {isAdmin && previewTemplate && (
              <Button
                onClick={() => {
                  setPreviewId(null);
                  openEdit(previewTemplate);
                }}
              >
                <Pencil size={14} className="mr-2" />
                Edit Template
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={o => {
          if (!o) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Existing contracts created from this
              template will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                deleteId && deleteMutation.mutate({ id: deleteId })
              }
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
