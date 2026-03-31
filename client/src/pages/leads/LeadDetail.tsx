import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Loader2,
  Pencil,
  MoreHorizontal,
  Mail,
  Phone,
  MapPin,
  Building2,
  TrendingUp,
  Flag,
  Paperclip,
  CheckSquare,
  Bell,
  FileText,
  Trash2,
  Download,
  Eye,
  Plus,
  X,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { CRMLayout } from "@/components/CRMLayout";
import { useAuth } from "@/_core/hooks/useAuth";

export default function LeadDetail({
  params,
  leadId: leadIdProp,
  backPath,
}: {
  params?: { id: string };
  leadId?: number;
  backPath?: string;
}) {
  const leadId = leadIdProp ?? (params ? parseInt(params.id) : 0);
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("profile");
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit mode state
  const [isEditMode, setIsEditMode] = useState(false);
  const [editFormData, setEditFormData] = useState<any>(null);

  // Task state
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    dueDate: "",
  });

  // Note state
  const [showCreateNote, setShowCreateNote] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editNoteContent, setEditNoteContent] = useState("");

  // Reminder state
  const [showCreateReminder, setShowCreateReminder] = useState(false);
  const [reminderForm, setReminderForm] = useState({ title: "", dueDate: "" });

  // Drag state for attachments
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Queries
  const {
    data: lead,
    isLoading,
    refetch: refetchLead,
  } = trpc.leads.getById.useQuery({ id: leadId });
  const { data: tasksData, refetch: refetchTasks } = trpc.tasks.list.useQuery(
    { leadId },
    { enabled: !!leadId }
  );
  const { data: notesData, refetch: refetchNotes } =
    trpc.leadNotes.list.useQuery({ leadId }, { enabled: !!leadId });
  const { data: remindersData, refetch: refetchReminders } =
    trpc.leadReminders.list.useQuery({ leadId }, { enabled: !!leadId });
  const { data: attachmentData, refetch: refetchAttachments } =
    trpc.leads.listAttachments.useQuery({ leadId }, { enabled: !!leadId });

  const tasks = tasksData || [];
  const notes = notesData || [];
  const reminders = remindersData || [];
  const attachments = attachmentData || [];

  // Initialize edit form data when lead loads
  useEffect(() => {
    if (lead && !editFormData) {
      setEditFormData({
        name: lead.name || "",
        email: lead.email || "",
        phone: lead.phone || "",
        location: lead.location || "",
        company: lead.company || "",
        industry: lead.industry || "",
        status: lead.status || "Open",
        priority: lead.priority || "Medium",
        value: lead.value || "",
      });
    }
  }, [lead, editFormData]);

  // Task mutations
  const createTaskMutation = trpc.tasks.create.useMutation({
    onSuccess: () => {
      refetchTasks();
      setShowCreateTask(false);
      setTaskForm({ title: "", description: "", dueDate: "" });
      toast.success("Task created");
    },
    onError: () => toast.error("Failed to create task"),
  });
  const updateTaskMutation = trpc.tasks.update.useMutation({
    onSuccess: () => {
      refetchTasks();
    },
    onError: () => toast.error("Failed to update task"),
  });
  const deleteTaskMutation = trpc.tasks.delete.useMutation({
    onSuccess: () => {
      refetchTasks();
      toast.success("Task deleted");
    },
    onError: () => toast.error("Failed to delete task"),
  });

  // Note mutations
  const createNoteMutation = trpc.leadNotes.create.useMutation({
    onSuccess: () => {
      refetchNotes();
      setShowCreateNote(false);
      setNoteContent("");
      toast.success("Note added");
    },
    onError: error => toast.error(error.message || "Failed to add note"),
  });
  const updateNoteMutation = trpc.leadNotes.update.useMutation({
    onSuccess: () => {
      refetchNotes();
      setEditingNoteId(null);
      toast.success("Note updated");
    },
    onError: error => toast.error(error.message || "Failed to update note"),
  });
  const deleteNoteMutation = trpc.leadNotes.delete.useMutation({
    onSuccess: () => {
      refetchNotes();
      toast.success("Note deleted");
    },
    onError: error => toast.error(error.message || "Failed to delete note"),
  });

  // Reminder mutations
  const createReminderMutation = trpc.leadReminders.create.useMutation({
    onSuccess: () => {
      refetchReminders();
      setShowCreateReminder(false);
      setReminderForm({ title: "", dueDate: "" });
      toast.success("Reminder created");
    },
    onError: () => toast.error("Failed to create reminder"),
  });
  const updateReminderMutation = trpc.leadReminders.update.useMutation({
    onSuccess: () => {
      refetchReminders();
    },
    onError: () => toast.error("Failed to update reminder"),
  });
  const deleteReminderMutation = trpc.leadReminders.delete.useMutation({
    onSuccess: () => {
      refetchReminders();
      toast.success("Reminder deleted");
    },
    onError: () => toast.error("Failed to delete reminder"),
  });

  // Attachment mutations
  const uploadAttachmentMutation = trpc.leads.uploadAttachment.useMutation({
    onSuccess: () => {
      refetchAttachments();
      toast.success("File uploaded");
    },
    onError: () => toast.error("Failed to upload file"),
  });
  const deleteAttachmentMutation = trpc.leads.deleteAttachment.useMutation({
    onSuccess: () => {
      refetchAttachments();
      toast.success("Attachment deleted");
    },
    onError: e => toast.error("Failed to delete attachment: " + e.message),
  });

  // Lead update mutation
  const updateLeadMutation = trpc.leads.update.useMutation({
    onSuccess: () => {
      refetchLead();
      setIsEditMode(false);
      toast.success("Lead updated");
    },
    onError: error => {
      console.error("Update error:", error);
      toast.error(error.message || "Failed to update lead");
    },
  });

  // File upload handler
  const handleFileUpload = async (file: File) => {
    if (isUploading) return;
    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = e => {
        const base64 = (e.target?.result as string).split(",")[1];
        uploadAttachmentMutation.mutate({
          leadId,
          filename: file.name,
          fileContent: base64,
          mimeType: file.type,
        });
        setIsUploading(false);
      };
      reader.onerror = () => {
        toast.error("Failed to read file");
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      toast.error("Failed to upload file");
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    files.forEach(file => handleFileUpload(file));
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => handleFileUpload(file));
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType?.includes("pdf")) return "📄";
    if (mimeType?.includes("image")) return "🖼️";
    if (mimeType?.includes("word") || mimeType?.includes("document"))
      return "📝";
    if (mimeType?.includes("excel") || mimeType?.includes("spreadsheet"))
      return "📊";
    return "📎";
  };

  const handleSaveEdit = () => {
    if (!editFormData) return;
    updateLeadMutation.mutate({
      id: leadId,
      name: editFormData.name,
      email: editFormData.email,
      phone: editFormData.phone,
      location: editFormData.location,
      company: editFormData.company,
      industry: editFormData.industry,
      status: editFormData.status,
      priority: editFormData.priority,
      value: editFormData.value ? parseFloat(editFormData.value) : undefined,
    });
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    if (lead) {
      setEditFormData({
        name: lead.name || "",
        email: lead.email || "",
        phone: lead.phone || "",
        location: lead.location || "",
        company: lead.company || "",
        industry: lead.industry || "",
        status: lead.status || "Open",
        priority: lead.priority || "Medium",
        value: lead.value || "",
      });
    }
  };

  if (isLoading) {
    return (
      <CRMLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-red-600" />
        </div>
      </CRMLayout>
    );
  }

  if (!lead) {
    return (
      <CRMLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Lead not found</p>
        </div>
      </CRMLayout>
    );
  }

  const tabs = [
    { id: "profile", label: "Profile", icon: <Flag className="w-4 h-4" /> },
    { id: "tasks", label: "Tasks", icon: <CheckSquare className="w-4 h-4" /> },
    {
      id: "attachments",
      label: "Attachments",
      icon: <Paperclip className="w-4 h-4" />,
    },
    { id: "reminders", label: "Reminders", icon: <Bell className="w-4 h-4" /> },
    { id: "notes", label: "Notes", icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <CRMLayout>
      <div className="space-y-6 pb-8">
        {/* Hero Header Card */}
        <div className="bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl p-8 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-1">{lead.name}</h1>
              <p className="text-red-100 text-sm">Lead ID: #{lead.id}</p>
            </div>
            <div className="flex gap-3">
              {activeTab === "profile" && !isEditMode && (
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                  onClick={() => setIsEditMode(true)}
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              )}
              {isEditMode && (
                <>
                  <Button
                    size="sm"
                    className="bg-white text-red-600 hover:bg-gray-100"
                    onClick={handleSaveEdit}
                    disabled={updateLeadMutation.isPending}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                onClick={() => navigate(`/leads/${leadId}/convert`)}
              >
                Convert to Customer
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Quick Info Row */}
          <div className="grid grid-cols-4 gap-4 pt-4 border-t border-red-500">
            {lead.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-red-200" />
                <div>
                  <p className="text-xs text-red-200">Email</p>
                  <p className="font-medium text-white text-sm">{lead.email}</p>
                </div>
              </div>
            )}
            {lead.phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-red-200" />
                <div>
                  <p className="text-xs text-red-200">Phone</p>
                  <p className="font-medium text-white text-sm">{lead.phone}</p>
                </div>
              </div>
            )}
            {lead.location && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-red-200" />
                <div>
                  <p className="text-xs text-red-200">Location</p>
                  <p className="font-medium text-white text-sm">
                    {lead.location}
                  </p>
                </div>
              </div>
            )}
            {lead.company && (
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-red-200" />
                <div>
                  <p className="text-xs text-red-200">Company</p>
                  <p className="font-medium text-white text-sm">
                    {lead.company}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="border-b border-gray-200 bg-white rounded-t-lg">
          <div className="flex gap-1 px-4">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-4 border-b-2 font-medium text-sm transition-all flex items-center gap-2 ${
                  activeTab === tab.id
                    ? "border-red-600 text-red-600"
                    : "border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ═══════════════ PROFILE TAB ═══════════════ */}
        {activeTab === "profile" && editFormData && (
          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-2 space-y-6">
              {isEditMode ? (
                <>
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="border-b border-gray-100">
                      <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <Mail className="h-4 w-4 text-red-600" />
                        Contact Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs text-gray-500 font-semibold uppercase">
                            Full Name
                          </label>
                          <input
                            type="text"
                            value={editFormData.name}
                            onChange={e =>
                              setEditFormData({
                                ...editFormData,
                                name: e.target.value,
                              })
                            }
                            className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 font-semibold uppercase">
                            Email
                          </label>
                          <input
                            type="email"
                            value={editFormData.email}
                            onChange={e =>
                              setEditFormData({
                                ...editFormData,
                                email: e.target.value,
                              })
                            }
                            className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 font-semibold uppercase">
                            Phone
                          </label>
                          <input
                            type="tel"
                            value={editFormData.phone}
                            onChange={e =>
                              setEditFormData({
                                ...editFormData,
                                phone: e.target.value,
                              })
                            }
                            className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 font-semibold uppercase">
                            Location
                          </label>
                          <input
                            type="text"
                            value={editFormData.location}
                            onChange={e =>
                              setEditFormData({
                                ...editFormData,
                                location: e.target.value,
                              })
                            }
                            className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-sm">
                    <CardHeader className="border-b border-gray-100">
                      <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-red-600" />
                        Company Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs text-gray-500 font-semibold uppercase">
                            Company
                          </label>
                          <input
                            type="text"
                            value={editFormData.company}
                            onChange={e =>
                              setEditFormData({
                                ...editFormData,
                                company: e.target.value,
                              })
                            }
                            className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 font-semibold uppercase">
                            Industry
                          </label>
                          <input
                            type="text"
                            value={editFormData.industry}
                            onChange={e =>
                              setEditFormData({
                                ...editFormData,
                                industry: e.target.value,
                              })
                            }
                            className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <>
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="border-b border-gray-100">
                      <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <Mail className="h-4 w-4 text-red-600" />
                        Contact Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-500 font-semibold uppercase">
                            Full Name
                          </p>
                          <p className="font-bold text-gray-900 mt-1">
                            {lead.name}
                          </p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-500 font-semibold uppercase">
                            Email
                          </p>
                          <p className="font-medium text-red-600 mt-1 break-all">
                            {lead.email || "—"}
                          </p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-500 font-semibold uppercase">
                            Phone
                          </p>
                          <p className="font-medium text-gray-900 mt-1">
                            {lead.phone || "—"}
                          </p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-500 font-semibold uppercase">
                            Location
                          </p>
                          <p className="font-medium text-gray-900 mt-1">
                            {lead.location || "—"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-sm">
                    <CardHeader className="border-b border-gray-100">
                      <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-red-600" />
                        Company Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-500 font-semibold uppercase">
                            Company
                          </p>
                          <p className="font-bold text-gray-900 mt-1">
                            {lead.company || "—"}
                          </p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-500 font-semibold uppercase">
                            Industry
                          </p>
                          <p className="font-medium text-gray-900 mt-1">
                            {lead.industry || "—"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>

            <div className="space-y-6">
              {isEditMode ? (
                <Card className="border-0 shadow-sm">
                  <CardHeader className="border-b border-gray-100">
                    <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-red-600" />
                      Lead Status
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    <div>
                      <label className="text-xs text-gray-500 font-semibold uppercase">
                        Status
                      </label>
                      <select
                        value={editFormData.status}
                        onChange={e =>
                          setEditFormData({
                            ...editFormData,
                            status: e.target.value,
                          })
                        }
                        className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                      >
                        <option>Open</option>
                        <option>In Progress</option>
                        <option>Qualified</option>
                        <option>Won</option>
                        <option>Lost</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 font-semibold uppercase">
                        Priority
                      </label>
                      <select
                        value={editFormData.priority}
                        onChange={e =>
                          setEditFormData({
                            ...editFormData,
                            priority: e.target.value,
                          })
                        }
                        className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                      >
                        <option>Low</option>
                        <option>Medium</option>
                        <option>High</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 font-semibold uppercase">
                        Value
                      </label>
                      <input
                        type="number"
                        value={editFormData.value}
                        onChange={e =>
                          setEditFormData({
                            ...editFormData,
                            value: e.target.value,
                          })
                        }
                        className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                        placeholder="0.00"
                      />
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-0 shadow-sm">
                  <CardHeader className="border-b border-gray-100">
                    <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-red-600" />
                      Lead Status
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 font-semibold uppercase">
                        Status
                      </p>
                      <p className="font-medium text-gray-900 mt-1 capitalize">
                        {lead.status || "—"}
                      </p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 font-semibold uppercase">
                        Priority
                      </p>
                      <p className="font-medium text-gray-900 mt-1 capitalize">
                        {lead.priority || "—"}
                      </p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 font-semibold uppercase">
                        Value
                      </p>
                      <p className="font-medium text-gray-900 mt-1">
                        $
                        {(lead.value || 0).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════ TASKS TAB ═══════════════ */}
        {activeTab === "tasks" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">
                Tasks ({tasks.length})
              </h2>
              <Button
                size="sm"
                onClick={() => setShowCreateTask(true)}
                className="bg-red-600 hover:bg-red-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Task
              </Button>
            </div>

            {showCreateTask && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Task title"
                      value={taskForm.title}
                      onChange={e =>
                        setTaskForm({ ...taskForm, title: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                    />
                    <textarea
                      placeholder="Description (optional)"
                      value={taskForm.description}
                      onChange={e =>
                        setTaskForm({
                          ...taskForm,
                          description: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
                      rows={3}
                    />
                    <input
                      type="date"
                      value={taskForm.dueDate}
                      onChange={e =>
                        setTaskForm({ ...taskForm, dueDate: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          if (!taskForm.title) {
                            toast.error("Please enter a task title");
                            return;
                          }
                          createTaskMutation.mutate({
                            leadId,
                            title: taskForm.title,
                            description: taskForm.description,
                            dueDate: taskForm.dueDate
                              ? new Date(taskForm.dueDate)
                              : undefined,
                          });
                        }}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Save Task
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setShowCreateTask(false);
                          setTaskForm({
                            title: "",
                            description: "",
                            dueDate: "",
                          });
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="space-y-2">
              {tasks.map((task: any) => (
                <Card
                  key={task.id}
                  className="border-0 shadow-sm hover:shadow-md transition-shadow"
                >
                  <CardContent className="pt-4 flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={e =>
                          updateTaskMutation.mutate({
                            id: task.id,
                            completed: e.target.checked,
                          })
                        }
                        className="w-5 h-5 rounded border-gray-300 text-red-600 focus:ring-red-600"
                      />
                      <div className="flex-1">
                        <p
                          className={`font-medium ${task.completed ? "line-through text-gray-400" : "text-gray-900"}`}
                        >
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-sm text-gray-600">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {task.dueDate && (
                        <span className="text-sm text-gray-600">
                          {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("Delete this task?")) {
                            deleteTaskMutation.mutate({ id: task.id });
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* ═══════════════ ATTACHMENTS TAB ═══════════════ */}
        {activeTab === "attachments" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">
                Attachments ({attachments.length})
              </h2>
            </div>

            {/* Drag and Drop Zone */}
            <div
              onDragOver={e => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                isDragging
                  ? "border-red-600 bg-red-50"
                  : "border-gray-300 bg-gray-50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileInputChange}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-2">
                <Paperclip className="h-8 w-8 text-gray-400" />
                <p className="text-sm font-medium text-gray-900">
                  Drag and drop files here
                </p>
                <p className="text-xs text-gray-600">or</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Browse Files
                </Button>
              </div>
            </div>

            {/* File List */}
            <div className="space-y-2">
              {attachments.map((attachment: any) => (
                <Card
                  key={attachment.id}
                  className="border-0 shadow-sm hover:shadow-md transition-shadow"
                >
                  <CardContent className="pt-4 flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      <span className="text-2xl">
                        {getFileIcon(attachment.mimeType)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {attachment.filename}
                        </p>
                        <p className="text-xs text-gray-600">
                          {(attachment.fileSize / 1024).toFixed(2)} KB •{" "}
                          {new Date(attachment.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 hover:bg-gray-100 rounded-lg"
                      >
                        <Download className="h-4 w-4 text-blue-600" />
                      </a>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("Delete this attachment?")) {
                            deleteAttachmentMutation.mutate({
                              attachmentId: attachment.id,
                            });
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* ═══════════════ REMINDERS TAB ═══════════════ */}
        {activeTab === "reminders" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">
                Reminders ({reminders.length})
              </h2>
              <Button
                size="sm"
                onClick={() => setShowCreateReminder(true)}
                className="bg-red-600 hover:bg-red-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Reminder
              </Button>
            </div>

            {showCreateReminder && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Reminder title"
                      value={reminderForm.title}
                      onChange={e =>
                        setReminderForm({
                          ...reminderForm,
                          title: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                    />
                    <input
                      type="date"
                      value={reminderForm.dueDate}
                      onChange={e =>
                        setReminderForm({
                          ...reminderForm,
                          dueDate: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          if (!reminderForm.title || !reminderForm.dueDate) {
                            toast.error("Please fill in all fields");
                            return;
                          }
                          createReminderMutation.mutate({
                            leadId,
                            title: reminderForm.title,
                            dueAt: new Date(reminderForm.dueDate),
                          });
                        }}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Save Reminder
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setShowCreateReminder(false);
                          setReminderForm({ title: "", dueDate: "" });
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="space-y-2">
              {reminders.map((reminder: any) => (
                <Card
                  key={reminder.id}
                  className="border-0 shadow-sm hover:shadow-md transition-shadow"
                >
                  <CardContent className="pt-4 flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      <input
                        type="checkbox"
                        checked={reminder.completed}
                        onChange={e =>
                          updateReminderMutation.mutate({
                            id: reminder.id,
                            completed: e.target.checked,
                          })
                        }
                        className="w-5 h-5 rounded border-gray-300 text-red-600 focus:ring-red-600"
                      />
                      <div className="flex-1">
                        <p
                          className={`font-medium ${reminder.completed ? "line-through text-gray-400" : "text-gray-900"}`}
                        >
                          {reminder.title}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {reminder.dueAt && (
                        <span className="text-sm text-gray-600">
                          {new Date(reminder.dueAt).toLocaleDateString()}
                        </span>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("Delete this reminder?")) {
                            deleteReminderMutation.mutate({ id: reminder.id });
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* ═══════════════ NOTES TAB ═══════════════ */}
        {activeTab === "notes" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">
                Notes ({notes.length})
              </h2>
            </div>

            {!showCreateNote && (
              <Button
                size="sm"
                onClick={() => setShowCreateNote(true)}
                className="bg-red-600 hover:bg-red-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Note
              </Button>
            )}

            {showCreateNote && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    <textarea
                      placeholder="Write a note..."
                      value={noteContent}
                      onChange={e => setNoteContent(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
                      rows={4}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          if (!noteContent.trim()) {
                            toast.error("Please enter a note");
                            return;
                          }
                          createNoteMutation.mutate({
                            leadId,
                            content: noteContent,
                          });
                        }}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Save Note
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setShowCreateNote(false);
                          setNoteContent("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="space-y-3">
              {notes.map((note: any) => (
                <Card key={note.id} className="border-0 shadow-sm">
                  <CardContent className="pt-4">
                    {editingNoteId === note.id ? (
                      <div className="space-y-3">
                        <textarea
                          value={editNoteContent}
                          onChange={e => setEditNoteContent(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
                          rows={3}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              if (!editNoteContent.trim()) {
                                toast.error("Please enter a note");
                                return;
                              }
                              updateNoteMutation.mutate({
                                id: note.id,
                                content: editNoteContent,
                              });
                            }}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingNoteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-medium text-gray-900">
                              {note.createdBy?.name || "Unknown"}
                            </p>
                            <p className="text-xs text-gray-600">
                              {new Date(note.createdAt).toLocaleString()}
                            </p>
                          </div>
                          {(user?.id === note.createdById ||
                            user?.role === "admin") && (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingNoteId(note.id);
                                  setEditNoteContent(note.content);
                                }}
                              >
                                <Pencil className="h-4 w-4 text-blue-600" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  if (confirm("Delete this note?")) {
                                    deleteNoteMutation.mutate({ id: note.id });
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          )}
                        </div>
                        <p className="text-gray-700 whitespace-pre-wrap">
                          {note.content}
                        </p>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </CRMLayout>
  );
}
