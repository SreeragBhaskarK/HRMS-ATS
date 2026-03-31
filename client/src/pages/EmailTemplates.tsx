import { useState, useCallback, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { CRMLayout } from "@/components/CRMLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Globe,
  Users,
  EyeOff,
  Mail,
  Search,
  Eye,
  Image as ImageIcon,
  Paperclip,
  X,
  FileText,
  Download,
} from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import ImageExt from "@tiptap/extension-image";

// ─── Merge Field Toolbar ──────────────────────────────────────────────────────
const MERGE_FIELDS = [
  { label: "Lead Name", value: "{{lead_name}}" },
  { label: "Email", value: "{{email}}" },
  { label: "Phone", value: "{{phone}}" },
  { label: "Company", value: "{{company}}" },
  { label: "Today's Date", value: "{{today_date}}" },
  { label: "Assigned To", value: "{{assigned_to}}" },
];

function MergeFieldButton({ onInsert }: { onInsert: (field: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="text-xs">
          {"{ }"} Merge Fields
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {MERGE_FIELDS.map(f => (
          <DropdownMenuItem key={f.value} onClick={() => onInsert(f.value)}>
            <span className="font-mono text-xs text-green-600 mr-2">
              {f.value}
            </span>
            {f.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── File size formatter ──────────────────────────────────────────────────────
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Attachment item type ─────────────────────────────────────────────────────
interface AttachmentItem {
  id?: number; // set after saving to DB
  filename: string;
  fileUrl: string;
  fileKey: string;
  mimeType: string;
  size: number;
  isNew?: boolean; // not yet saved to DB
}

// ─── Rich Text Editor ─────────────────────────────────────────────────────────
function RichEditor({
  content,
  onChange,
  attachments,
  onAttachmentsChange,
}: {
  content: string;
  onChange: (html: string) => void;
  attachments: AttachmentItem[];
  onAttachmentsChange: (items: AttachmentItem[]) => void;
}) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({ openOnClick: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      ImageExt.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: {
          style:
            "max-width: 100%; height: auto; display: block; margin: 8px 0;",
        },
      }),
    ],
    content,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  const insertMergeField = useCallback(
    (field: string) => {
      editor?.chain().focus().insertContent(field).run();
    },
    [editor]
  );

  // Upload image and insert into editor
  const handleImageUpload = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    const allowed = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
    ];
    if (!allowed.includes(file.type)) {
      toast.error("Only JPG, PNG, GIF, WebP images are allowed");
      return;
    }

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/upload/email-image", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Upload failed");
      }
      const { url } = await res.json();
      editor?.chain().focus().setImage({ src: url, alt: file.name }).run();
      toast.success("Image inserted");
    } catch (err: any) {
      toast.error(err.message || "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  // Upload attachment file
  const handleAttachmentUpload = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File must be under 10MB");
      return;
    }
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
    ];
    if (!allowed.includes(file.type)) {
      toast.error(
        "Only PDF, DOC, DOCX, PPT, PPTX, and image files are allowed"
      );
      return;
    }

    setUploadingAttachment(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload/email-attachment", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Upload failed");
      }
      const data = await res.json();
      onAttachmentsChange([
        ...attachments,
        {
          filename: data.filename,
          fileUrl: data.url,
          fileKey: data.key,
          mimeType: data.mimeType,
          size: data.size,
          isNew: true,
        },
      ]);
      toast.success(`"${data.filename}" attached`);
    } catch (err: any) {
      toast.error(err.message || "Attachment upload failed");
    } finally {
      setUploadingAttachment(false);
    }
  };

  const removeAttachment = (index: number) => {
    onAttachmentsChange(attachments.filter((_, i) => i !== index));
  };

  if (!editor) return null;

  return (
    <div className="border rounded-md overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 border-b bg-gray-50 dark:bg-gray-800">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`h-7 px-2 text-xs font-bold ${editor.isActive("bold") ? "bg-gray-200 dark:bg-gray-700" : ""}`}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          B
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`h-7 px-2 text-xs italic ${editor.isActive("italic") ? "bg-gray-200 dark:bg-gray-700" : ""}`}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          I
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`h-7 px-2 text-xs underline ${editor.isActive("underline") ? "bg-gray-200 dark:bg-gray-700" : ""}`}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          U
        </Button>
        <div className="w-px h-5 bg-gray-300 mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`h-7 px-2 text-xs ${editor.isActive("heading", { level: 2 }) ? "bg-gray-200 dark:bg-gray-700" : ""}`}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          H2
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`h-7 px-2 text-xs ${editor.isActive("bulletList") ? "bg-gray-200 dark:bg-gray-700" : ""}`}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          • List
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`h-7 px-2 text-xs ${editor.isActive("orderedList") ? "bg-gray-200 dark:bg-gray-700" : ""}`}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          1. List
        </Button>
        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Insert Image button */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs gap-1"
          onClick={() => imageInputRef.current?.click()}
          disabled={uploadingImage}
          title="Insert image (JPG, PNG, GIF, WebP — max 10MB)"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          {uploadingImage ? "Uploading…" : "Image"}
        </Button>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) handleImageUpload(file);
            e.target.value = "";
          }}
        />

        <div className="w-px h-5 bg-gray-300 mx-1" />
        <MergeFieldButton onInsert={insertMergeField} />
      </div>

      {/* Editor area */}
      <EditorContent
        editor={editor}
        className="min-h-[200px] p-3 prose prose-sm dark:prose-invert max-w-none focus:outline-none
          [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[180px]
          [&_.ProseMirror_img]:max-w-full [&_.ProseMirror_img]:h-auto [&_.ProseMirror_img]:block [&_.ProseMirror_img]:my-2"
      />

      {/* Attachment section */}
      <div className="border-t bg-gray-50 dark:bg-gray-800 p-2">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
            Attachments {attachments.length > 0 && `(${attachments.length})`}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs gap-1"
            onClick={() => attachInputRef.current?.click()}
            disabled={uploadingAttachment}
            title="Attach PDF, DOC, DOCX, PPT, PPTX, or image (max 10MB)"
          >
            <Paperclip className="w-3.5 h-3.5" />
            {uploadingAttachment ? "Uploading…" : "Attach File"}
          </Button>
          <input
            ref={attachInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.ppt,.pptx,image/jpeg,image/png,image/gif,image/webp"
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0];
              if (file) handleAttachmentUpload(file);
              e.target.value = "";
            }}
          />
        </div>

        {attachments.length === 0 ? (
          <p className="text-xs text-gray-400 italic">
            No attachments. Click "Attach File" to add PDF, DOC, PPT, or images.
          </p>
        ) : (
          <div className="space-y-1">
            {attachments.map((att, i) => (
              <div
                key={i}
                className="flex items-center gap-2 bg-white dark:bg-gray-900 border rounded px-2 py-1"
              >
                <FileText className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span className="text-xs truncate flex-1 min-w-0">
                  {att.filename}
                </span>
                <span className="text-xs text-gray-400 shrink-0">
                  {formatFileSize(att.size)}
                </span>
                <a
                  href={att.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-green-500 shrink-0"
                  title="Download"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => removeAttachment(i)}
                  className="text-gray-400 hover:text-red-500 shrink-0"
                  title="Remove attachment"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Visibility Badge ─────────────────────────────────────────────────────────
function VisibilityBadge({ visibility }: { visibility: string }) {
  if (visibility === "global")
    return (
      <Badge variant="secondary" className="gap-1 text-green-700 bg-green-100">
        <Globe className="w-3 h-3" /> Global
      </Badge>
    );
  if (visibility === "role")
    return (
      <Badge variant="secondary" className="gap-1 text-green-700 bg-green-100">
        <Users className="w-3 h-3" /> Role-based
      </Badge>
    );
  return (
    <Badge variant="secondary" className="gap-1 text-gray-600 bg-gray-100">
      <EyeOff className="w-3 h-3" /> Private
    </Badge>
  );
}

// ─── Template Form Dialog ─────────────────────────────────────────────────────
interface TemplateFormProps {
  open: boolean;
  onClose: () => void;
  initial?: {
    id?: number;
    name?: string;
    subject?: string;
    content?: string;
    visibility?: string;
    visibleToRoles?: string[];
    attachments?: AttachmentItem[];
  } | null;
  isAdmin: boolean;
}

function TemplateFormDialog({
  open,
  onClose,
  initial,
  isAdmin,
}: TemplateFormProps) {
  const utils = trpc.useUtils();
  const isEdit = !!initial?.id;

  const [name, setName] = useState(initial?.name ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [visibility, setVisibility] = useState<"private" | "role" | "global">(
    (initial?.visibility as "private" | "role" | "global") ?? "private"
  );
  const [visibleToRoles, setVisibleToRoles] = useState<string[]>(
    initial?.visibleToRoles ?? []
  );
  const [attachments, setAttachments] = useState<AttachmentItem[]>(
    initial?.attachments ?? []
  );

  const createMutation = trpc.emailTemplates.create.useMutation({
    onSuccess: async data => {
      // Save any new attachments
      await saveNewAttachments(data.id);
      toast.success("Template created");
      utils.emailTemplates.list.invalidate();
      onClose();
    },
    onError: e => toast.error(e.message),
  });

  const updateMutation = trpc.emailTemplates.update.useMutation({
    onSuccess: async () => {
      if (initial?.id) await saveNewAttachments(initial.id);
      toast.success("Template updated");
      utils.emailTemplates.list.invalidate();
      onClose();
    },
    onError: e => toast.error(e.message),
  });

  const addAttachmentMutation = trpc.emailTemplates.addAttachment.useMutation();
  const removeAttachmentMutation =
    trpc.emailTemplates.removeAttachment.useMutation();

  const saveNewAttachments = async (templateId: number) => {
    // Save newly uploaded attachments to DB
    const newOnes = attachments.filter(a => a.isNew);
    for (const att of newOnes) {
      try {
        await addAttachmentMutation.mutateAsync({
          templateId,
          filename: att.filename,
          fileUrl: att.fileUrl,
          fileKey: att.fileKey,
          mimeType: att.mimeType,
          size: att.size,
        });
      } catch (err: any) {
        console.error("Failed to save attachment:", err);
      }
    }

    // Remove attachments that were deleted (have id but not in current list)
    if (initial?.attachments) {
      const removedIds = initial.attachments
        .filter(a => a.id && !attachments.find(b => b.id === a.id))
        .map(a => a.id!);
      for (const id of removedIds) {
        try {
          await removeAttachmentMutation.mutateAsync({ attachmentId: id });
        } catch (err: any) {
          console.error("Failed to remove attachment:", err);
        }
      }
    }
  };

  const handleSubmit = () => {
    if (!name.trim()) return toast.error("Template name is required");
    if (!subject.trim()) return toast.error("Subject is required");
    if (!content.trim() || content === "<p></p>")
      return toast.error("Content is required");

    if (isEdit && initial?.id) {
      updateMutation.mutate({
        id: initial.id,
        name,
        subject,
        content,
        visibility,
        visibleToRoles,
      });
    } else {
      createMutation.mutate({
        name,
        subject,
        content,
        visibility,
        visibleToRoles,
      });
    }
  };

  const toggleRole = (role: string) => {
    setVisibleToRoles(prev =>
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    );
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Template" : "New Email Template"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Template Name *</Label>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Welcome Email"
              className="mt-1"
            />
          </div>

          <div>
            <Label>Subject *</Label>
            <Input
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="e.g. Welcome {{lead_name}}!"
              className="mt-1"
            />
          </div>

          <div>
            <Label>Email Body *</Label>
            <p className="text-xs text-gray-500 mb-1">
              Use the toolbar to format text, insert images, and attach files.
              Images will be responsive (max-width: 100%).
            </p>
            <div className="mt-1">
              <RichEditor
                content={content}
                onChange={setContent}
                attachments={attachments}
                onAttachmentsChange={setAttachments}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Visibility</Label>
              <Select
                value={visibility}
                onValueChange={v =>
                  setVisibility(v as "private" | "role" | "global")
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private (only me)</SelectItem>
                  <SelectItem value="role">Role-based</SelectItem>
                  {isAdmin && (
                    <SelectItem value="global">Global (everyone)</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {visibility === "role" && (
              <div>
                <Label>Visible to Roles</Label>
                <div className="flex gap-2 mt-2 flex-wrap">
                  {["admin", "staff", "trainer"].map(role => (
                    <Button
                      key={role}
                      type="button"
                      variant={
                        visibleToRoles.includes(role) ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => toggleRole(role)}
                      className="capitalize"
                    >
                      {role}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending
              ? "Saving..."
              : isEdit
                ? "Save Changes"
                : "Create Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Preview Dialog ───────────────────────────────────────────────────────────
function PreviewDialog({
  open,
  onClose,
  template,
}: {
  open: boolean;
  onClose: () => void;
  template: {
    name: string;
    subject: string;
    content: string;
    attachments?: AttachmentItem[];
  } | null;
}) {
  if (!template) return null;

  // Replace merge fields with sample data
  const sampleData: Record<string, string> = {
    "{{lead_name}}": "John Doe",
    "{{email}}": "john@example.com",
    "{{phone}}": "+1 555-0100",
    "{{company}}": "Acme Corp",
    "{{today_date}}": new Date().toLocaleDateString(),
    "{{assigned_to}}": "Jane Smith",
  };

  const renderContent = (text: string) => {
    let result = text;
    for (const [key, val] of Object.entries(sampleData)) {
      result = result.replaceAll(
        key,
        `<mark class="bg-yellow-100 px-0.5 rounded">${val}</mark>`
      );
    }
    return result;
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preview: {template.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="bg-gray-50 dark:bg-gray-800 rounded p-3">
            <p className="text-xs text-gray-500 mb-1">Subject</p>
            <p
              className="font-medium"
              dangerouslySetInnerHTML={{
                __html: renderContent(template.subject),
              }}
            />
          </div>
          <div className="border rounded p-4">
            <p className="text-xs text-gray-500 mb-2">
              Body (sample data filled in)
            </p>
            <div
              className="prose prose-sm dark:prose-invert max-w-none [&_img]:max-w-full [&_img]:h-auto"
              dangerouslySetInnerHTML={{
                __html: renderContent(template.content),
              }}
            />
          </div>
          {template.attachments && template.attachments.length > 0 && (
            <div className="border rounded p-3">
              <p className="text-xs text-gray-500 mb-2">
                Attachments ({template.attachments.length})
              </p>
              <div className="space-y-1">
                {template.attachments.map((att, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="truncate flex-1">{att.filename}</span>
                    <span className="text-xs text-gray-400">
                      {formatFileSize(att.size)}
                    </span>
                    <a
                      href={att.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-600 hover:underline text-xs"
                    >
                      Download
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function EmailTemplates() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [filter, setFilter] = useState<"all" | "mine" | "global" | "role">(
    "all"
  );
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editTemplate, setEditTemplate] = useState<{
    id: number;
    name: string;
    subject: string;
    content: string;
    visibility: string;
    visibleToRoles: string[];
    attachments: AttachmentItem[];
  } | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<{
    name: string;
    subject: string;
    content: string;
    attachments?: AttachmentItem[];
  } | null>(null);

  const utils = trpc.useUtils();

  const { data: templates = [], isLoading } = trpc.emailTemplates.list.useQuery(
    { filter }
  );

  const deleteMutation = trpc.emailTemplates.delete.useMutation({
    onSuccess: () => {
      toast.success("Template deleted");
      utils.emailTemplates.list.invalidate();
    },
    onError: e => toast.error(e.message),
  });

  const updateMutation = trpc.emailTemplates.update.useMutation({
    onSuccess: () => {
      toast.success("Template updated");
      utils.emailTemplates.list.invalidate();
    },
    onError: e => toast.error(e.message),
  });

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete template "${name}"?`)) return;
    deleteMutation.mutate({ id });
  };

  const handleToggleLock = (id: number, isLocked: boolean) => {
    updateMutation.mutate({ id, isLocked: !isLocked });
  };

  const handleEdit = (t: (typeof templates)[0]) => {
    let roles: string[] = [];
    try {
      roles = JSON.parse(t.visibleToRoles || "[]");
    } catch {}
    setEditTemplate({
      id: t.id,
      name: t.name,
      subject: t.subject,
      content: "", // will be fetched
      visibility: t.visibility,
      visibleToRoles: roles,
      attachments: [],
    });
    // Fetch full content + attachments
    utils.emailTemplates.get.fetch({ id: t.id }).then(full => {
      setEditTemplate(prev =>
        prev
          ? {
              ...prev,
              content: full.content,
              attachments: (full.attachments || []).map((a: any) => ({
                id: a.id,
                filename: a.filename,
                fileUrl: a.fileUrl,
                fileKey: a.fileKey,
                mimeType: a.mimeType,
                size: a.size,
              })),
            }
          : null
      );
    });
  };

  const filtered = templates.filter(
    t =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Email Templates</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Create and manage reusable email templates with merge fields,
              images, and attachments
            </p>
          </div>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Template
          </Button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4 flex-wrap">
          <Tabs
            value={filter}
            onValueChange={v => setFilter(v as typeof filter)}
          >
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="mine">My Templates</TabsTrigger>
              <TabsTrigger value="global">Global</TabsTrigger>
              <TabsTrigger value="role">Role-based</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="pl-9"
            />
          </div>
        </div>

        {/* Template Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="h-40 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Mail className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No templates found</p>
            <p className="text-sm mt-1">
              Create your first email template to get started
            </p>
            <Button className="mt-4" onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" /> Create Template
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(template => {
              const canEdit = isAdmin || template.createdBy === user?.id;
              const canDelete = isAdmin || template.createdBy === user?.id;
              let roles: string[] = [];
              try {
                roles = JSON.parse(template.visibleToRoles || "[]");
              } catch {}

              return (
                <Card
                  key={template.id}
                  className="relative group hover:shadow-md transition-shadow"
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base truncate flex items-center gap-2">
                          {template.isLocked && (
                            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                          {template.name}
                        </CardTitle>
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {template.subject}
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 shrink-0"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              utils.emailTemplates.get
                                .fetch({ id: template.id })
                                .then(full => {
                                  setPreviewTemplate({
                                    name: full.name,
                                    subject: full.subject,
                                    content: full.content,
                                    attachments: (full.attachments || []).map(
                                      (a: any) => ({
                                        id: a.id,
                                        filename: a.filename,
                                        fileUrl: a.fileUrl,
                                        fileKey: a.fileKey,
                                        mimeType: a.mimeType,
                                        size: a.size,
                                      })
                                    ),
                                  });
                                });
                            }}
                          >
                            <Eye className="w-4 h-4 mr-2" /> Preview
                          </DropdownMenuItem>
                          {canEdit && !template.isLocked && (
                            <DropdownMenuItem
                              onClick={() => handleEdit(template)}
                            >
                              <Edit className="w-4 h-4 mr-2" /> Edit
                            </DropdownMenuItem>
                          )}
                          {isAdmin && (
                            <DropdownMenuItem
                              onClick={() =>
                                handleToggleLock(template.id, template.isLocked)
                              }
                            >
                              {template.isLocked ? (
                                <>
                                  <Unlock className="w-4 h-4 mr-2" /> Unlock
                                </>
                              ) : (
                                <>
                                  <Lock className="w-4 h-4 mr-2" /> Lock
                                </>
                              )}
                            </DropdownMenuItem>
                          )}
                          {canDelete && (
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() =>
                                handleDelete(template.id, template.name)
                              }
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <VisibilityBadge visibility={template.visibility} />
                      {template.visibility === "role" && roles.length > 0 && (
                        <span className="text-xs text-gray-500">
                          {roles.join(", ")}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Used {template.usageCount} times</span>
                      <span>
                        {new Date(template.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Form */}
      {showForm && (
        <TemplateFormDialog
          open={showForm}
          onClose={() => setShowForm(false)}
          initial={null}
          isAdmin={isAdmin}
        />
      )}

      {/* Edit Form */}
      {editTemplate && (
        <TemplateFormDialog
          open={!!editTemplate}
          onClose={() => setEditTemplate(null)}
          initial={editTemplate}
          isAdmin={isAdmin}
        />
      )}

      {/* Preview */}
      <PreviewDialog
        open={!!previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        template={previewTemplate}
      />
    </CRMLayout>
  );
}
