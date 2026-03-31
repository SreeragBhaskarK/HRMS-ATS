import { useState } from "react";
import { CRMLayout } from "@/components/CRMLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Plus, Edit2, Trash2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { TemplateCard } from "@/components/TemplateCard";
import { ApplyTemplateModal } from "@/components/ApplyTemplateModal";
import { CreateTemplateModal } from "@/components/CreateTemplateModal";
import { EditTemplateModal } from "@/components/EditTemplateModal";
import { DeleteTemplateConfirmationDialog } from "@/components/DeleteTemplateConfirmationDialog";
import { TemplatePreviewModal } from "@/components/TemplatePreviewModal";

export default function AdminWorkflowManagement() {
  const [activeTab, setActiveTab] = useState("categories");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    categoryId: 0,
    color: "#3B82F6",
  });
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [isApplyTemplateOpen, setIsApplyTemplateOpen] = useState(false);
  const [isCreateTemplateOpen, setIsCreateTemplateOpen] = useState(false);
  const [isEditTemplateOpen, setIsEditTemplateOpen] = useState(false);
  const [selectedEditTemplate, setSelectedEditTemplate] = useState<any>(null);
  const [isDeleteTemplateOpen, setIsDeleteTemplateOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<any>(null);
  const [isTemplatePreviewOpen, setIsTemplatePreviewOpen] = useState(false);
  const [templateToPreview, setTemplateToPreview] = useState<any>(null);

  // Queries
  const { data: categories = [], refetch: refetchCategories } =
    trpc.workflow.getCategories.useQuery();
  const {
    data: categoriesWithStatuses = [],
    refetch: refetchCategoriesWithStatuses,
  } = trpc.workflow.getCategoriesWithStatuses.useQuery();
  const { data: backoutReasons = [], refetch: refetchReasons } =
    trpc.workflow.getBackoutReasons.useQuery();
  const { data: templates = [], refetch: refetchTemplates } =
    trpc.workflow.getTemplates.useQuery();

  // Mutations
  const createCategoryMutation = trpc.workflow.createCategory.useMutation({
    onSuccess: () => {
      toast.success("Category created successfully");
      refetchCategories();
      setIsCreateOpen(false);
      setFormData({ name: "", categoryId: 0, color: "#3B82F6" });
    },
    onError: error => toast.error(error.message),
  });

  const updateCategoryMutation = trpc.workflow.updateCategory.useMutation({
    onSuccess: () => {
      toast.success("Category updated successfully");
      refetchCategories();
      setIsEditOpen(false);
      setSelectedItem(null);
    },
    onError: error => toast.error(error.message),
  });

  const deleteCategoryMutation = trpc.workflow.deleteCategory.useMutation({
    onSuccess: () => {
      toast.success("Category deleted successfully");
      refetchCategories();
      setIsDeleteOpen(false);
      setSelectedItem(null);
      setDeleteError(null);
    },
    onError: error => {
      setDeleteError(error.message);
      toast.error(error.message);
    },
  });

  const createStatusMutation = trpc.workflow.createStatus.useMutation({
    onSuccess: () => {
      toast.success("Status created successfully");
      refetchCategoriesWithStatuses();
      setIsCreateOpen(false);
      setFormData({ name: "", categoryId: 0, color: "#3B82F6" });
    },
    onError: error => toast.error(error.message),
  });

  const updateStatusMutation = trpc.workflow.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status updated successfully");
      refetchCategoriesWithStatuses();
      setIsEditOpen(false);
      setSelectedItem(null);
    },
    onError: error => toast.error(error.message),
  });

  const deleteStatusMutation = trpc.workflow.deleteStatus.useMutation({
    onSuccess: () => {
      toast.success("Status deleted successfully");
      refetchCategoriesWithStatuses();
      setIsDeleteOpen(false);
      setSelectedItem(null);
      setDeleteError(null);
    },
    onError: error => {
      setDeleteError(error.message);
      toast.error(error.message);
    },
  });

  const createReasonMutation = trpc.workflow.createBackoutReason.useMutation({
    onSuccess: () => {
      toast.success("Reason created successfully");
      refetchReasons();
      setIsCreateOpen(false);
      setFormData({ name: "", categoryId: 0, color: "#3B82F6" });
    },
    onError: error => toast.error(error.message),
  });

  const updateReasonMutation = trpc.workflow.updateBackoutReason.useMutation({
    onSuccess: () => {
      toast.success("Reason updated successfully");
      refetchReasons();
      setIsEditOpen(false);
      setSelectedItem(null);
    },
    onError: error => toast.error(error.message),
  });

  const deleteReasonMutation = trpc.workflow.deleteBackoutReason.useMutation({
    onSuccess: () => {
      toast.success("Reason deleted successfully");
      refetchReasons();
      setIsDeleteOpen(false);
      setSelectedItem(null);
      setDeleteError(null);
    },
    onError: error => {
      setDeleteError(error.message);
      toast.error(error.message);
    },
  });

  const applyTemplateMutation = trpc.workflow.applyTemplate.useMutation({
    onSuccess: () => {
      toast.success("Template applied successfully!");
      refetchCategories();
      refetchCategoriesWithStatuses();
      refetchReasons();
      setIsApplyTemplateOpen(false);
      setSelectedTemplate(null);
    },
    onError: error => toast.error(error.message),
  });

  const deleteTemplateMutation = trpc.workflow.deleteTemplate.useMutation({
    onSuccess: () => {
      toast.success("Template deleted successfully");
      refetchTemplates();
      setIsDeleteOpen(false);
      setSelectedItem(null);
    },
    onError: error => toast.error(error.message),
  });

  const updateTemplateMutation = trpc.workflow.updateTemplate.useMutation({
    onSuccess: () => {
      toast.success("Template updated successfully");
      refetchTemplates();
      setIsEditTemplateOpen(false);
      setSelectedEditTemplate(null);
    },
    onError: error => toast.error(error.message),
  });

  const deleteTemplateMutationHandler =
    trpc.workflow.deleteTemplate.useMutation({
      onSuccess: () => {
        toast.success("Template deleted successfully");
        refetchTemplates();
        setIsDeleteTemplateOpen(false);
        setTemplateToDelete(null);
      },
      onError: error => toast.error(error.message),
    });

  const applyTemplateForPreview = trpc.workflow.applyTemplate.useMutation({
    onSuccess: () => {
      toast.success("Template applied successfully!");
      refetchCategories();
      refetchCategoriesWithStatuses();
      refetchReasons();
      setIsTemplatePreviewOpen(false);
      setTemplateToPreview(null);
    },
    onError: error => toast.error(error.message),
  });

  // Handlers
  const handleCreateCategory = () => {
    if (!formData.name.trim()) {
      toast.error("Category name is required");
      return;
    }
    createCategoryMutation.mutate({ name: formData.name });
  };

  const handleUpdateCategory = () => {
    if (!formData.name.trim()) {
      toast.error("Category name is required");
      return;
    }
    updateCategoryMutation.mutate({ id: selectedItem.id, name: formData.name });
  };

  const handleDeleteCategory = () => {
    deleteCategoryMutation.mutate({ id: selectedItem.id });
  };

  const handleCreateStatus = () => {
    if (!formData.name.trim() || formData.categoryId === 0) {
      toast.error("Status name and category are required");
      return;
    }
    createStatusMutation.mutate({
      name: formData.name,
      categoryId: formData.categoryId,
      color: formData.color,
    });
  };

  const handleUpdateStatus = () => {
    if (!formData.name.trim()) {
      toast.error("Status name is required");
      return;
    }
    updateStatusMutation.mutate({
      id: selectedItem.id,
      name: formData.name,
      color: formData.color,
    });
  };

  const handleDeleteStatus = () => {
    deleteStatusMutation.mutate({ id: selectedItem.id });
  };

  const handleCreateReason = () => {
    if (!formData.name.trim()) {
      toast.error("Reason name is required");
      return;
    }
    createReasonMutation.mutate({ name: formData.name });
  };

  const handleUpdateReason = () => {
    if (!formData.name.trim()) {
      toast.error("Reason name is required");
      return;
    }
    updateReasonMutation.mutate({ id: selectedItem.id, name: formData.name });
  };

  const handleDeleteReason = () => {
    deleteReasonMutation.mutate({ id: selectedItem.id });
  };

  const openCreateDialog = (type: string) => {
    setFormData({ name: "", categoryId: 0, color: "#3B82F6" });
    setSelectedItem(null);
    setDeleteError(null);
    setIsCreateOpen(true);
  };

  const openEditDialog = (item: any, type: string) => {
    setSelectedItem(item);
    setFormData({
      name: item.name,
      categoryId: item.categoryId || 0,
      color: item.color || "#3B82F6",
    });
    setDeleteError(null);
    setIsEditOpen(true);
  };

  const openDeleteDialog = (item: any) => {
    setSelectedItem(item);
    setDeleteError(null);
    setIsDeleteOpen(true);
  };

  return (
    <CRMLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Workflow Management
            </h1>
            <p className="text-gray-600 mt-2">
              Configure categories, statuses, and backout reasons for your CRM
              workflow
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="statuses">Statuses</TabsTrigger>
            <TabsTrigger value="reasons">Backout Reasons</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
          </TabsList>

          {/* Categories Tab */}
          <TabsContent value="categories" className="space-y-4">
            <div className="flex justify-end">
              <Button
                onClick={() => openCreateDialog("category")}
                className="bg-red-600 hover:bg-red-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Category
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Lead Categories</CardTitle>
                <CardDescription>
                  Manage workflow categories for organizing leads
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Leads Count</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((category: any) => {
                      const leadsCount = category.leadsCount || 0;
                      const isInUse = leadsCount > 0;
                      return (
                        <TableRow key={category.id}>
                          <TableCell className="font-medium">
                            {category.name}
                          </TableCell>
                          <TableCell>{leadsCount}</TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                openEditDialog(category, "category")
                              }
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => openDeleteDialog(category)}
                              disabled={isInUse}
                              title={
                                isInUse
                                  ? `Cannot delete - ${leadsCount} lead${leadsCount !== 1 ? "s" : ""} assigned`
                                  : ""
                              }
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Statuses Tab */}
          <TabsContent value="statuses" className="space-y-4">
            <div className="flex justify-end">
              <Button
                onClick={() => openCreateDialog("status")}
                className="bg-red-600 hover:bg-red-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Status
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Lead Statuses</CardTitle>
                <CardDescription>
                  Manage statuses for each category
                </CardDescription>
              </CardHeader>
              <CardContent>
                {categoriesWithStatuses.map((category: any) => (
                  <div key={category.id} className="mb-6">
                    <h3 className="font-semibold text-lg mb-3">
                      {category.name}
                    </h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Status Name</TableHead>
                          <TableHead>Color</TableHead>
                          <TableHead>Leads Count</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {category.statuses?.map((status: any) => (
                          <TableRow key={status.id}>
                            <TableCell className="font-medium">
                              {status.name}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-6 h-6 rounded"
                                  style={{ backgroundColor: status.color }}
                                ></div>
                                <span className="text-sm">{status.color}</span>
                              </div>
                            </TableCell>
                            <TableCell>{status.leadsCount || 0}</TableCell>
                            <TableCell className="text-right space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditDialog(status, "status")}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => openDeleteDialog(status)}
                                disabled={status.leadsCount > 0}
                                title={
                                  status.leadsCount > 0
                                    ? `Cannot delete - ${status.leadsCount} lead${status.leadsCount !== 1 ? "s" : ""} assigned`
                                    : ""
                                }
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Backout Reasons Tab */}
          <TabsContent value="reasons" className="space-y-4">
            <div className="flex justify-end">
              <Button
                onClick={() => openCreateDialog("reason")}
                className="bg-red-600 hover:bg-red-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Reason
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Backout Reasons</CardTitle>
                <CardDescription>
                  Manage reasons for lead backouts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reason Name</TableHead>
                      <TableHead>Leads Count</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {backoutReasons.map((reason: any) => {
                      const leadsCount = reason.leadsCount || 0;
                      const isInUse = leadsCount > 0;
                      return (
                        <TableRow key={reason.id}>
                          <TableCell className="font-medium">
                            {reason.name}
                          </TableCell>
                          <TableCell>{leadsCount}</TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDialog(reason, "reason")}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => openDeleteDialog(reason)}
                              disabled={isInUse}
                              title={
                                isInUse
                                  ? `Cannot delete - ${leadsCount} lead${leadsCount !== 1 ? "s" : ""} assigned`
                                  : ""
                              }
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Templates Tab */}
          <TabsContent value="templates" className="space-y-4">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold mb-2">
                  Workflow Templates
                </h3>
                <p className="text-sm text-gray-600">
                  Choose a preset workflow template to quickly set up your
                  categories, statuses, and backout reasons.
                </p>
              </div>
              <Button
                onClick={() => setIsCreateTemplateOpen(true)}
                className="gap-2"
              >
                <Plus className="w-4 h-4" />
                Create Template
              </Button>
            </div>

            {templates.length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-gray-500">
                    No templates available
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {templates.map(template => {
                  const isPreset = [
                    "Sales Pipeline",
                    "Recruitment",
                    "Support Tickets",
                  ].includes(template.name);
                  return (
                    <TemplateCard
                      key={template.id}
                      template={template}
                      isPreset={isPreset}
                      onApply={templateId => {
                        const selectedTemplate = templates.find(
                          t => t.id === templateId
                        );
                        setTemplateToPreview(selectedTemplate);
                        setIsTemplatePreviewOpen(true);
                      }}
                      onEdit={tmpl => {
                        setSelectedEditTemplate(tmpl);
                        setIsEditTemplateOpen(true);
                      }}
                      onDelete={templateId => {
                        const tmpl = templates.find(t => t.id === templateId);
                        setTemplateToDelete(tmpl);
                        setIsDeleteTemplateOpen(true);
                      }}
                      isLoading={applyTemplateMutation.isPending}
                    />
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog
        open={isCreateOpen || isEditOpen}
        onOpenChange={open => {
          if (!open) {
            setIsCreateOpen(false);
            setIsEditOpen(false);
            setSelectedItem(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isEditOpen ? "Edit" : "Create"}{" "}
              {activeTab === "categories"
                ? "Category"
                : activeTab === "statuses"
                  ? "Status"
                  : "Reason"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={e =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter name"
              />
            </div>

            {activeTab === "statuses" && !isEditOpen && (
              <div>
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.categoryId.toString()}
                  onValueChange={val =>
                    setFormData({ ...formData, categoryId: parseInt(val) })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat: any) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {activeTab === "statuses" && (
              <div>
                <Label htmlFor="color">Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="color"
                    type="color"
                    value={formData.color}
                    onChange={e =>
                      setFormData({ ...formData, color: e.target.value })
                    }
                    className="w-12 h-10"
                  />
                  <Input
                    type="text"
                    value={formData.color}
                    onChange={e =>
                      setFormData({ ...formData, color: e.target.value })
                    }
                    placeholder="#3B82F6"
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsCreateOpen(false);
                setIsEditOpen(false);
                setSelectedItem(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (activeTab === "categories") {
                  isEditOpen ? handleUpdateCategory() : handleCreateCategory();
                } else if (activeTab === "statuses") {
                  isEditOpen ? handleUpdateStatus() : handleCreateStatus();
                } else {
                  isEditOpen ? handleUpdateReason() : handleCreateReason();
                }
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              {isEditOpen ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete{" "}
              {activeTab === "categories"
                ? "Category"
                : activeTab === "statuses"
                  ? "Status"
                  : "Reason"}
              ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteError ? (
                <div className="flex items-center gap-2 text-red-600 mt-2">
                  <AlertCircle className="w-4 h-4" />
                  {deleteError}
                </div>
              ) : (
                "This action cannot be undone."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (activeTab === "categories") {
                  handleDeleteCategory();
                } else if (activeTab === "statuses") {
                  handleDeleteStatus();
                } else {
                  handleDeleteReason();
                }
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Apply Template Modal */}
      <ApplyTemplateModal
        template={selectedTemplate}
        isOpen={isApplyTemplateOpen}
        isLoading={applyTemplateMutation.isPending}
        onClose={() => {
          setIsApplyTemplateOpen(false);
          setSelectedTemplate(null);
        }}
        onApply={clearExisting => {
          if (selectedTemplate) {
            applyTemplateMutation.mutate({
              templateId: selectedTemplate.id,
              clearExisting,
            });
          }
        }}
      />

      <CreateTemplateModal
        open={isCreateTemplateOpen}
        onOpenChange={setIsCreateTemplateOpen}
        onSuccess={() => {
          refetchTemplates();
          setIsCreateTemplateOpen(false);
        }}
      />

      <EditTemplateModal
        open={isEditTemplateOpen}
        onOpenChange={setIsEditTemplateOpen}
        template={selectedEditTemplate}
        onSuccess={() => {
          refetchTemplates();
          setIsEditTemplateOpen(false);
          setSelectedEditTemplate(null);
        }}
      />

      <DeleteTemplateConfirmationDialog
        open={isDeleteTemplateOpen}
        onOpenChange={setIsDeleteTemplateOpen}
        templateName={templateToDelete?.name || ""}
        templateDescription={templateToDelete?.description}
        isLoading={deleteTemplateMutationHandler.isPending}
        onConfirm={() => {
          if (templateToDelete) {
            deleteTemplateMutationHandler.mutate({
              templateId: templateToDelete.id,
            });
          }
        }}
      />

      <TemplatePreviewModal
        open={isTemplatePreviewOpen}
        onOpenChange={setIsTemplatePreviewOpen}
        template={templateToPreview}
        isLoading={applyTemplateForPreview.isPending}
        onApply={() => {
          if (templateToPreview) {
            applyTemplateForPreview.mutate({
              templateId: templateToPreview.id,
              clearExisting: true,
            });
          }
        }}
      />
    </CRMLayout>
  );
}
