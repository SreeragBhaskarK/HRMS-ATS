import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  User,
  Mail,
  Phone,
  Building2,
  MapPin,
  FileText,
  Clock,
  CheckCircle2,
  Copy,
  X,
  MoreVertical,
  Edit2,
  ChevronRight,
  Briefcase,
  Paperclip,
  Bell,
  MessageSquare,
  Activity,
  Save,
  XCircle,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useNotifications } from "@/contexts/NotificationContext";

interface LeadDetailModalProps {
  leadId?: string | null;
  lead?: any;
  onClose: () => void;
  onEdit?: () => void;
}

const DEFAULT_TABS = [
  { id: "profile", label: "Profile", icon: "user", order: 1, isActive: true },
  {
    id: "tasks",
    label: "Tasks",
    icon: "check-square",
    order: 2,
    isActive: true,
  },
  {
    id: "attachments",
    label: "Attachments",
    icon: "paperclip",
    order: 3,
    isActive: true,
  },
  {
    id: "reminders",
    label: "Reminders",
    icon: "bell",
    order: 4,
    isActive: true,
  },
  {
    id: "notes",
    label: "Notes",
    icon: "message-square",
    order: 5,
    isActive: true,
  },
  {
    id: "activity",
    label: "Activity Log",
    icon: "activity",
    order: 6,
    isActive: true,
  },
];

const getTabIcon = (iconName: string) => {
  const iconMap: Record<string, React.ReactNode> = {
    user: <User className="w-4 h-4" />,
    "check-square": <CheckCircle2 className="w-4 h-4" />,
    paperclip: <Paperclip className="w-4 h-4" />,
    bell: <Bell className="w-4 h-4" />,
    "message-square": <MessageSquare className="w-4 h-4" />,
    activity: <Activity className="w-4 h-4" />,
  };
  return iconMap[iconName] || <FileText className="w-4 h-4" />;
};

export function LeadDetailModal({
  leadId,
  lead,
  onClose,
  onEdit,
}: LeadDetailModalProps) {
  const [activeTab, setActiveTab] = useState("profile");
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [editLock, setEditLock] = useState<any>(null);
  const [assignmentHistory, setAssignmentHistory] = useState<any[]>([]);
  const [changeHistory, setChangeHistory] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCreateNote, setShowCreateNote] = useState(false);
  const [showCreateReminder, setShowCreateReminder] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    dueDate: "",
  });
  const [noteForm, setNoteForm] = useState({ content: "" });
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState("");
  const [editingTaskDescription, setEditingTaskDescription] = useState("");
  const [editingTaskDueDate, setEditingTaskDueDate] = useState("");
  const [reminderForm, setReminderForm] = useState({ title: "", dueDate: "" });
  const [editingReminderId, setEditingReminderId] = useState<number | null>(
    null
  );
  const [editingReminderTitle, setEditingReminderTitle] = useState("");
  const [editingReminderDueDate, setEditingReminderDueDate] = useState("");

  // Upload attachment mutation
  const uploadAttachmentMutation = trpc.leads.uploadAttachment.useMutation();
  const utils = trpc.useUtils();

  // Task mutations
  const createTaskMutation = trpc.tasks.create.useMutation({
    onSuccess: () => {
      setTaskForm({ title: "", description: "", dueDate: "" });
      setShowCreateTask(false);
      utils.tasks.list.invalidate();
      toast.success("Task created");
    },
    onError: () => toast.error("Failed to create task"),
  });
  const updateTaskMutation = trpc.tasks.update.useMutation({
    onSuccess: () => utils.tasks.list.invalidate(),
    onError: () => toast.error("Failed to update task"),
  });
  const deleteTaskMutation = trpc.tasks.delete.useMutation({
    onSuccess: () => {
      utils.tasks.list.invalidate();
      toast.success("Task deleted");
    },
    onError: () => toast.error("Failed to delete task"),
  });

  // Note mutations
  const createNoteMutation = trpc.leadNotes.create.useMutation({
    onSuccess: () => {
      setNoteForm({ content: "" });
      setShowCreateNote(false);
      utils.leadNotes.list.invalidate();
      toast.success("Note added");
    },
    onError: () => toast.error("Failed to add note"),
  });
  const updateNoteMutation = trpc.leadNotes.update.useMutation({
    onSuccess: () => {
      setEditingNoteId(null);
      setEditingNoteContent("");
      utils.leadNotes.list.invalidate();
      toast.success("Note updated");
    },
    onError: () => toast.error("Failed to update note"),
  });
  const deleteNoteMutation = trpc.leadNotes.delete.useMutation({
    onSuccess: () => {
      utils.leadNotes.list.invalidate();
      toast.success("Note deleted");
    },
    onError: () => toast.error("Failed to delete note"),
  });

  // Reminder mutations
  const createReminderMutation = trpc.leadReminders.create.useMutation({
    onSuccess: () => {
      setReminderForm({ title: "", dueDate: "" });
      setShowCreateReminder(false);
      utils.leadReminders.list.invalidate();
      toast.success("Reminder created");
    },
    onError: () => toast.error("Failed to create reminder"),
  });
  const updateReminderMutation = trpc.leadReminders.update.useMutation({
    onSuccess: () => utils.leadReminders.list.invalidate(),
    onError: () => toast.error("Failed to update reminder"),
  });
  const deleteReminderMutation = trpc.leadReminders.delete.useMutation({
    onSuccess: () => {
      utils.leadReminders.list.invalidate();
      toast.success("Reminder deleted");
    },
    onError: () => toast.error("Failed to delete reminder"),
  });

  // Attachment delete mutation
  const deleteAttachmentMutation = trpc.leads.deleteAttachment.useMutation({
    onSuccess: () => {
      attachmentsQuery.refetch();
      toast.success("Attachment deleted");
    },
    onError: () => toast.error("Failed to delete attachment"),
  });

  // Fetch attachments
  const attachmentsQuery = trpc.leads.listAttachments.useQuery(
    { leadId: lead?.id || 0 },
    { enabled: !!lead?.id }
  );

  useEffect(() => {
    if (attachmentsQuery.data) {
      setAttachments(attachmentsQuery.data);
    }
  }, [attachmentsQuery.data]);

  const handleFileUpload = async (file: File) => {
    try {
      const reader = new FileReader();
      reader.onload = async e => {
        const fileContent = e.target?.result as string;
        const base64Content = fileContent.split(",")[1] || fileContent;

        await uploadAttachmentMutation.mutateAsync({
          leadId: lead?.id || 0,
          filename: file.name,
          fileContent: base64Content,
          mimeType: file.type || "application/octet-stream",
        });

        // Refresh attachments list
        await attachmentsQuery.refetch();
        toast.success(`${file.name} uploaded successfully`);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload file");
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.classList.add("border-teal-400", "bg-teal-50");
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.currentTarget.classList.remove("border-teal-400", "bg-teal-50");
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.classList.remove("border-teal-400", "bg-teal-50");
    const files = Array.from(e.dataTransfer.files);
    files.forEach(file => handleFileUpload(file));
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => handleFileUpload(file));
  };

  // Fetch tabs from database
  const { data: dbTabs = [] } = trpc.leadTabs.list.useQuery();

  // Use database tabs if available, otherwise use defaults
  const displayTabs =
    dbTabs.length > 0
      ? dbTabs
          .filter(t => t.isActive)
          .sort((a, b) => (a.order || 0) - (b.order || 0))
      : DEFAULT_TABS.filter(t => t.isActive);
  const [notifiedEditLock, setNotifiedEditLock] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState<any>(null);
  const [leadData, setLead] = useState(lead);

  // Fetch edit lock status
  const { data: currentLock } = trpc.leads.getEditLock.useQuery(
    { leadId: lead?.id || 0 },
    { enabled: !!lead?.id, refetchInterval: 5000 }
  );

  // Fetch full history (assignments + changes)
  const { data: history } = trpc.leads.getFullHistory.useQuery(
    { leadId: lead?.id || 0 },
    { enabled: !!lead?.id }
  );

  // Fetch attachments
  const { data: attachmentData } = trpc.leads.listAttachments.useQuery(
    { leadId: lead?.id || 0 },
    { enabled: !!lead?.id }
  );

  // Fetch tasks for lead
  const { data: tasksData } = trpc.tasks.list.useQuery(
    { leadId: lead?.id || 0 },
    { enabled: !!lead?.id }
  );

  // Fetch notes for lead
  const { data: notesData } = trpc.leadNotes.list.useQuery(
    { leadId: lead?.id || 0 },
    { enabled: !!lead?.id }
  );

  // Fetch reminders for lead
  const { data: remindersData } = trpc.leadReminders.list.useQuery(
    { leadId: lead?.id || 0 },
    { enabled: !!lead?.id }
  );

  useEffect(() => {
    if (currentLock) {
      setEditLock(currentLock);
      // Send notification if another user is editing
      if (
        currentLock.userId !== user?.id &&
        currentLock.userId !== notifiedEditLock
      ) {
        addNotification(
          "Lead Being Edited",
          `${currentLock.userName} is currently editing this lead`,
          {
            type: "info",
            direction: (user?.notificationPreference as any) || "right-to-left",
            duration: 5000,
          }
        );
        setNotifiedEditLock(currentLock.userId);
      }
    } else if (notifiedEditLock !== null) {
      // Edit lock was released
      addNotification(
        "Lead Editing Complete",
        "The lead is no longer being edited",
        {
          type: "success",
          direction: (user?.notificationPreference as any) || "right-to-left",
          duration: 3000,
        }
      );
      setNotifiedEditLock(null);
    }
  }, [
    currentLock,
    user?.id,
    notifiedEditLock,
    addNotification,
    user?.notificationPreference,
  ]);

  useEffect(() => {
    if (history) {
      setAssignmentHistory(history.assignmentHistory || []);
      setChangeHistory(history.changes || []);
    }
  }, [history]);

  useEffect(() => {
    if (attachmentData) {
      setAttachments(attachmentData);
    }
  }, [attachmentData]);

  useEffect(() => {
    if (tasksData) {
      setTasks(Array.isArray(tasksData) ? tasksData : []);
    }
  }, [tasksData]);

  useEffect(() => {
    if (notesData) {
      setNotes(Array.isArray(notesData) ? notesData : []);
    }
  }, [notesData]);

  useEffect(() => {
    if (remindersData) {
      setReminders(Array.isArray(remindersData) ? remindersData : []);
    }
  }, [remindersData]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  const handleEditClick = () => {
    setIsEditing(true);
    setEditFormData({ ...leadData });
  };

  const handleSaveClick = async () => {
    try {
      await trpc.leads.update.mutate({
        id: leadData.id,
        ...editFormData,
      });
      setLead(editFormData);
      setIsEditing(false);
      toast.success("Lead updated successfully");
    } catch (error) {
      toast.error("Failed to update lead");
    }
  };

  const handleCancelClick = () => {
    setIsEditing(false);
    setEditFormData(null);
  };

  const handleFieldChange = (field: string, value: any) => {
    setEditFormData({
      ...editFormData,
      [field]: value,
    });
  };

  const renderLeadInfo = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-12 bg-gray-200 rounded animate-pulse" />
          ))}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 1: Lead Information */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Lead Information
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Name
                </label>
                {isEditing ? (
                  <Input
                    value={editFormData?.name || ""}
                    onChange={e => handleFieldChange("name", e.target.value)}
                    className="mt-1 text-sm"
                  />
                ) : (
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {leadData?.name || "—"}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Position
                </label>
                {isEditing ? (
                  <Input
                    value={editFormData?.position || ""}
                    onChange={e =>
                      handleFieldChange("position", e.target.value)
                    }
                    className="mt-1 text-sm"
                  />
                ) : (
                  <p className="text-sm text-gray-700 mt-1">
                    {leadData?.position || "—"}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Email
                </label>
                {isEditing ? (
                  <Input
                    type="email"
                    value={editFormData?.email || ""}
                    onChange={e => handleFieldChange("email", e.target.value)}
                    className="mt-1 text-sm"
                  />
                ) : (
                  <div className="flex items-center gap-2 mt-1">
                    <a
                      href={`mailto:${leadData?.email}`}
                      className="text-sm text-blue-600 hover:underline truncate"
                    >
                      {leadData?.email || "—"}
                    </a>
                    {leadData?.email && (
                      <button
                        onClick={() => copyToClipboard(leadData.email, "Email")}
                        className="p-1 hover:bg-gray-100 rounded"
                        title="Copy email"
                      >
                        <Copy className="w-3 h-3 text-gray-500" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Phone
                </label>
                {isEditing ? (
                  <Input
                    value={editFormData?.phone || ""}
                    onChange={e => handleFieldChange("phone", e.target.value)}
                    className="mt-1 text-sm"
                  />
                ) : (
                  <div className="flex items-center gap-2 mt-1">
                    <a
                      href={`tel:${leadData?.phone}`}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      {leadData?.phone || "—"}
                    </a>
                    {leadData?.phone && (
                      <button
                        onClick={() => copyToClipboard(leadData.phone, "Phone")}
                        className="p-1 hover:bg-gray-100 rounded"
                        title="Copy phone"
                      >
                        <Copy className="w-3 h-3 text-gray-500" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Company
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.company || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Address
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.address || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  City
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.city || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  State
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.state || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Country
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.country || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Zip Code
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.zipCode || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: General Information */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              General Information
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Status
                </label>
                <div className="mt-1">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      lead?.status === "open"
                        ? "bg-green-100 text-green-800"
                        : lead?.status === "won"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {lead?.status
                      ? lead.status.charAt(0).toUpperCase() +
                        lead.status.slice(1)
                      : "—"}
                  </span>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Assigned To
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {typeof lead?.assignedTo === "object" &&
                  lead?.assignedTo?.name
                    ? lead.assignedTo.name
                    : typeof lead?.assignedTo === "string"
                      ? lead.assignedTo
                      : "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Created Date
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.createdAt
                    ? new Date(lead.createdAt).toLocaleDateString()
                    : "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Last Contact
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.lastContact
                    ? new Date(lead.lastContact).toLocaleDateString()
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Custom Fields */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Custom Fields
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Experience
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.experience || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Technology
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.technology || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Open to Relocate
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.openToRelocate ? "Yes" : "No"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Visa Status
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.visaStatus || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Education (BS Year)
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.bsYear || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Education (MS Year)
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.msYear || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Trainer
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.trainer || "—"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">
                  Team Lead
                </label>
                <p className="text-sm text-gray-700 mt-1">
                  {lead?.teamLead || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={!!leadId} onOpenChange={onClose}>
      <DialogContent
        className="w-full max-w-5xl h-[90vh] p-0 bg-white border-0 rounded-xl shadow-2xl flex flex-col overflow-hidden"
        showCloseButton={false}
      >
        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* HEADER SECTION */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        <div className="bg-gradient-to-r from-red-600 to-red-700 text-white px-8 py-6 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-2xl font-bold">{lead?.name || "Lead"}</h2>
            {lead?.id && (
              <p className="text-red-100 text-sm mt-1">Lead ID: #{lead.id}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            title="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* TABS NAVIGATION */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        <div className="border-b border-gray-200 bg-gray-50 px-8 py-0 flex items-center gap-0 flex-shrink-0 overflow-x-auto scrollbar-hide z-10">
          {displayTabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-4 whitespace-nowrap text-sm font-medium transition-all flex items-center gap-2 border-b-2 ${
                activeTab === tab.id
                  ? "border-red-600 text-red-600 bg-white"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              {getTabIcon(tab.icon)}
              {tab.label}
              {tab.badge && (
                <span className="ml-1 bg-red-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* ACTION BUTTONS */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        <div className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-end gap-3 flex-shrink-0 z-10">
          {!isEditing ? (
            <Button
              onClick={handleEditClick}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Edit2 className="w-4 h-4" />
              Edit
            </Button>
          ) : (
            <>
              <Button
                onClick={handleSaveClick}
                className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Save
              </Button>
              <Button
                onClick={handleCancelClick}
                variant="outline"
                className="flex items-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                Cancel
              </Button>
            </>
          )}
          <Button className="bg-red-600 hover:bg-red-700 text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Convert to Customer
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Archive</DropdownMenuItem>
              <DropdownMenuItem>Delete</DropdownMenuItem>
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuItem>Export</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* CONTENT AREA */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-8 bg-gray-50 min-h-0">
          {activeTab === "profile" && renderLeadInfo()}
          {activeTab === "tasks" && (
            <div className="space-y-4">
              <button
                onClick={() => setShowCreateTask(!showCreateTask)}
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition text-sm font-medium"
              >
                + Create Task
              </button>

              {showCreateTask && (
                <div className="bg-white p-4 rounded-lg border border-gray-200 space-y-3">
                  <input
                    type="text"
                    placeholder="Task title"
                    value={taskForm.title}
                    onChange={e =>
                      setTaskForm({ ...taskForm, title: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <textarea
                    placeholder="Description (optional)"
                    value={taskForm.description}
                    onChange={e =>
                      setTaskForm({ ...taskForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    rows={2}
                  />
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={e =>
                      setTaskForm({ ...taskForm, dueDate: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        if (taskForm.title.trim()) {
                          createTaskMutation.mutate({
                            title: taskForm.title,
                            description: taskForm.description || undefined,
                            relatedLeadId: lead?.id,
                            dueDate: taskForm.dueDate
                              ? new Date(taskForm.dueDate)
                              : undefined,
                          });
                        }
                      }}
                      className="px-3 py-1 bg-teal-600 text-white rounded text-sm hover:bg-teal-700"
                      disabled={createTaskMutation.isPending}
                    >
                      {createTaskMutation.isPending ? "Saving..." : "Save"}
                    </button>
                    <button
                      onClick={() => setShowCreateTask(false)}
                      className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {tasks && tasks.length > 0 ? (
                <div className="space-y-2">
                  {tasks.map((task: any) => {
                    const canDelete =
                      user?.id === task.createdBy || user?.role === "admin";
                    return (
                      <div
                        key={task.id}
                        className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:bg-gray-50"
                      >
                        <input
                          type="checkbox"
                          checked={task.status === "completed"}
                          onChange={e => {
                            updateTaskMutation.mutate({
                              id: task.id,
                              status: e.target.checked
                                ? "completed"
                                : "pending",
                            });
                          }}
                          className="w-4 h-4 cursor-pointer"
                        />
                        <div className="flex-1">
                          <p
                            className={`text-sm font-medium ${task.status === "completed" ? "line-through text-gray-400" : "text-gray-900"}`}
                          >
                            {task.title}
                          </p>
                          {task.dueDate && (
                            <p className="text-xs text-gray-500 mt-1">
                              Due: {new Date(task.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        {canDelete && (
                          <button
                            onClick={() => {
                              if (confirm("Delete this task?")) {
                                deleteTaskMutation.mutate({ id: task.id });
                              }
                            }}
                            className="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckCircle2 className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No tasks yet</p>
                </div>
              )}
            </div>
          )}
          {activeTab === "attachments" && (
            <div className="space-y-4">
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-teal-400 hover:bg-teal-50 transition cursor-pointer"
                onDragOver={handleDragOver}
              >
                <Paperclip className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600">
                  Drag and drop files here or click to upload
                </p>
                <input
                  type="file"
                  multiple
                  onChange={handleFileInputChange}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  Click to browse
                </label>
              </div>
              {attachments && attachments.length > 0 ? (
                <div className="space-y-3">
                  {attachments.map((attachment: any) => (
                    <div
                      key={attachment.id}
                      className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200 hover:bg-gray-50 transition"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <Paperclip className="w-4 h-4 text-gray-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <a
                            href={attachment.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-teal-600 hover:text-teal-700 hover:underline truncate block"
                            title={attachment.filename}
                          >
                            {attachment.filename}
                          </a>
                          <p className="text-xs text-gray-500 mt-1">
                            {attachment.uploaderName} •{" "}
                            {new Date(
                              attachment.createdAt
                            ).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <a
                          href={attachment.fileUrl}
                          download={attachment.filename}
                          className="p-2 hover:bg-gray-200 rounded transition"
                          title="Download"
                        >
                          <FileText className="w-4 h-4 text-gray-600" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Paperclip className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No attachments yet</p>
                </div>
              )}
            </div>
          )}
          {activeTab === "reminders" && (
            <div className="space-y-4">
              <button
                onClick={() => setShowCreateReminder(!showCreateReminder)}
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition text-sm font-medium"
              >
                + Create Reminder
              </button>
              {showCreateReminder && (
                <div className="bg-white p-4 rounded-lg border border-gray-200 space-y-3">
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        if (reminderForm.title.trim() && reminderForm.dueDate) {
                          createReminderMutation.mutate({
                            leadId: lead?.id || 0,
                            title: reminderForm.title,
                            dueAt: new Date(reminderForm.dueDate),
                          });
                        }
                      }}
                      className="px-3 py-1 bg-teal-600 text-white rounded text-sm hover:bg-teal-700"
                      disabled={createReminderMutation.isPending}
                    >
                      {createReminderMutation.isPending ? "Saving..." : "Save"}
                    </button>
                    <button
                      onClick={() => setShowCreateReminder(false)}
                      className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {reminders && reminders.length > 0 ? (
                <div className="space-y-2">
                  {reminders.map((reminder: any) => (
                    <div
                      key={reminder.id}
                      className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200"
                    >
                      <input
                        type="checkbox"
                        checked={reminder.isCompleted}
                        onChange={e => {
                          updateReminderMutation.mutate({
                            id: reminder.id,
                            isCompleted: e.target.checked,
                          });
                        }}
                        className="w-4 h-4 cursor-pointer"
                      />
                      <div className="flex-1">
                        <p
                          className={`text-sm font-medium ${reminder.isCompleted ? "line-through text-gray-400" : "text-gray-900"}`}
                        >
                          {reminder.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Due: {new Date(reminder.dueAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          if (confirm("Delete this reminder?")) {
                            deleteReminderMutation.mutate({ id: reminder.id });
                          }
                        }}
                        className="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No reminders yet</p>
                </div>
              )}
            </div>
          )}
          {activeTab === "notes" && (
            <div className="space-y-4">
              <button
                onClick={() => setShowCreateNote(!showCreateNote)}
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition text-sm font-medium"
              >
                + Add Note
              </button>
              {showCreateNote && (
                <div className="bg-white p-4 rounded-lg border border-gray-200 space-y-3">
                  <textarea
                    placeholder="Write your note here..."
                    value={noteForm.content}
                    onChange={e => setNoteForm({ content: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        if (noteForm.content.trim()) {
                          createNoteMutation.mutate({
                            leadId: lead?.id || 0,
                            content: noteForm.content,
                          });
                        }
                      }}
                      className="px-3 py-1 bg-teal-600 text-white rounded text-sm hover:bg-teal-700"
                      disabled={createNoteMutation.isPending}
                    >
                      {createNoteMutation.isPending ? "Saving..." : "Save"}
                    </button>
                    <button
                      onClick={() => setShowCreateNote(false)}
                      className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {notes && notes.length > 0 ? (
                <div className="space-y-3">
                  {notes.map((note: any) => (
                    <div
                      key={note.id}
                      className="bg-white p-4 rounded-lg border border-gray-200"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {note.authorName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(note.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {(user?.id === note.authorId ||
                          user?.role === "admin") && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setEditingNoteId(note.id);
                                setEditingNoteContent(note.content);
                              }}
                              className="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                              title="Edit"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => {
                                if (confirm("Delete this note?")) {
                                  deleteNoteMutation.mutate({ id: note.id });
                                }
                              }}
                              className="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                              title="Delete"
                            >
                              🗑️
                            </button>
                          </div>
                        )}
                      </div>
                      {editingNoteId === note.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={editingNoteContent}
                            onChange={e =>
                              setEditingNoteContent(e.target.value)
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            rows={3}
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                if (editingNoteContent.trim()) {
                                  updateNoteMutation.mutate({
                                    id: note.id,
                                    content: editingNoteContent,
                                  });
                                }
                              }}
                              className="px-3 py-1 bg-teal-600 text-white rounded text-sm hover:bg-teal-700"
                              disabled={updateNoteMutation.isPending}
                            >
                              {updateNoteMutation.isPending
                                ? "Saving..."
                                : "Save"}
                            </button>
                            <button
                              onClick={() => {
                                setEditingNoteId(null);
                                setEditingNoteContent("");
                              }}
                              className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">
                          {note.content}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No notes yet</p>
                </div>
              )}
            </div>
          )}
          {activeTab === "activity" && (
            <div className="space-y-6">
              {/* Edit Lock Status */}
              {editLock && editLock.userId !== user?.id && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                    <p className="text-sm font-semibold text-yellow-900">
                      Currently being edited
                    </p>
                  </div>
                  <p className="text-sm text-yellow-800">
                    <strong>{editLock.userName}</strong> is editing this lead
                  </p>
                  <p className="text-xs text-yellow-700 mt-1">
                    Lock expires at{" "}
                    {new Date(editLock.expiresAt).toLocaleTimeString()}
                  </p>
                </div>
              )}

              {/* Assignment History */}
              {assignmentHistory.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-4">
                    Assignment History
                  </h3>
                  <div className="space-y-3">
                    {assignmentHistory.map((entry: any, idx: number) => (
                      <div key={idx} className="flex gap-3 text-sm">
                        <div className="w-2 h-2 bg-red-600 rounded-full mt-1.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-gray-900">
                            <strong>
                              {entry.action === "assigned"
                                ? "Assigned"
                                : entry.action === "unassigned"
                                  ? "Unassigned"
                                  : "Role changed"}
                            </strong>
                            {entry.action === "assigned" && ` to ${entry.role}`}
                            {entry.action === "role_changed" &&
                              ` from ${entry.previousRole} to ${entry.role}`}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(entry.changedAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Change History */}
              {changeHistory.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-4">
                    Change History
                  </h3>
                  <div className="space-y-3">
                    {changeHistory
                      .slice(0, 10)
                      .map((entry: any, idx: number) => (
                        <div key={idx} className="flex gap-3 text-sm">
                          <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0" />
                          <div className="flex-1">
                            <p className="text-gray-900">
                              <strong>{entry.fieldName}</strong> was changed
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(entry.changedAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {assignmentHistory.length === 0 && changeHistory.length === 0 && (
                <div className="text-center py-12">
                  <Activity className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No activity yet</p>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
