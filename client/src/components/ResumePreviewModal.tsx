import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle2, AlertCircle, Edit2, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ResumePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  parsedData: Record<string, any>;
  rawData: Record<string, any>;
  resumeUrl?: string;
  resumeKey?: string;
}

export function ResumePreviewModal({
  isOpen,
  onClose,
  parsedData,
  rawData,
  resumeUrl,
  resumeKey,
}: ResumePreviewModalProps) {
  const [editedData, setEditedData] = useState<Record<string, any>>({});
  const [isEditing, setIsEditing] = useState(false);

  // Sync editedData with parsedData when modal opens or parsedData changes
  useEffect(() => {
    if (isOpen && parsedData) {
      setEditedData(parsedData);
      setIsEditing(false);
    }
  }, [isOpen, parsedData]);

  const createLeadMutation = trpc.leads.create.useMutation({
    onSuccess: () => {
      toast.success(
        "Lead Created Successfully! The lead has been created from the parsed resume."
      );
      onClose();
      // Refresh leads list
      trpc.useUtils().leads.list.invalidate();
    },
    onError: error => {
      toast.error(error.message || "Failed to create the lead.");
    },
  });

  const handleFieldChange = (field: string, value: string) => {
    setEditedData((prev: any) => ({
      ...prev,
      [field]: value || undefined,
    }));
  };

  const handleCreateLead = () => {
    // Validate required fields
    if (!editedData.name) {
      toast.error("Missing Required Field. Lead name is required.");
      return;
    }

    // Create lead with edited data and resume URLs
    createLeadMutation.mutate({
      name: editedData.name,
      email: editedData.email,
      phone: editedData.phone,
      company: editedData.company,
      position: editedData.position,
      address: editedData.address,
      city: editedData.city,
      state: editedData.state,
      country: editedData.country,
      source: editedData.source || "Resume",
      status: editedData.status || "open",
      resumeUrl,
      resumeKey,
      resumeUploadedAt: resumeUrl ? new Date() : undefined,
    } as any);
  };

  const fieldGroups = {
    "Lead Information": [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
      { key: "company", label: "Company" },
      { key: "position", label: "Position" },
      { key: "website", label: "Website" },
    ],
    "General Information": [
      { key: "address", label: "Address" },
      { key: "city", label: "City" },
      { key: "state", label: "State" },
      { key: "country", label: "Country" },
      { key: "zipCode", label: "Zip Code" },
    ],
    "Custom Fields": [
      { key: "bsYear", label: "BS Year" },
      { key: "msYear", label: "MS Year" },
      { key: "visaStatus", label: "Visa Status" },
      { key: "yearOfExperience", label: "Year of Experience" },
      { key: "technology", label: "Technology" },
      { key: "teamLead", label: "Team Lead" },
      { key: "dayMarketing", label: "Day Marketing" },
      { key: "trainer", label: "Trainer" },
      { key: "onboardingMonth", label: "Onboarding Month" },
      { key: "testingHappyFlow", label: "Testing Happy Flow" },
      { key: "minCommittedIncome", label: "Min Committed Income" },
      { key: "openToRelocate", label: "Open to Relocate" },
    ],
  };

  const filledFields = Object.entries(editedData).filter(([, v]) => v).length;
  const totalFields = Object.keys(editedData).length || 1; // Prevent division by zero

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Resume Preview & Confirmation</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-sm text-gray-600">Fields Extracted</p>
                  <p className="text-2xl font-bold">{filledFields}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-sm text-gray-600">Total Fields</p>
                  <p className="text-2xl font-bold">{totalFields}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 bg-teal-100 rounded-full flex items-center justify-center">
                  <span className="text-teal-600 font-bold text-sm">
                    {Math.round((filledFields / totalFields) * 100)}%
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Completion</p>
                  <p className="text-2xl font-bold">Complete</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Tabs for different field groups */}
          <Tabs defaultValue="Lead Information" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              {Object.keys(fieldGroups).map(group => (
                <TabsTrigger key={group} value={group}>
                  {group}
                </TabsTrigger>
              ))}
            </TabsList>

            {Object.entries(fieldGroups).map(([group, fields]) => (
              <TabsContent key={group} value={group} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {fields.map(({ key, label, required }) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {label}
                        {required && <span className="text-red-500">*</span>}
                      </label>
                      <Input
                        value={editedData[key] || ""}
                        onChange={e => handleFieldChange(key, e.target.value)}
                        disabled={!isEditing}
                        placeholder={`Enter ${label.toLowerCase()}`}
                        className={editedData[key] ? "bg-green-50" : ""}
                      />
                    </div>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          {/* Info Box */}
          <Card className="p-4 bg-amber-50 border-amber-200">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-800">
                <p className="font-medium mb-1">Review the extracted data:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Green fields contain extracted data</li>
                  <li>Empty fields were not found in the resume</li>
                  <li>
                    Click "Edit" to modify any field before creating the lead
                  </li>
                  <li>Name is required to create a lead</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={createLeadMutation.isPending}
            >
              Cancel
            </Button>
            {!isEditing ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                  className="border-teal-600 text-teal-600 hover:bg-teal-50"
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit Data
                </Button>
                <Button
                  onClick={handleCreateLead}
                  disabled={createLeadMutation.isPending}
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  {createLeadMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Create Lead
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditedData(parsedData);
                    setIsEditing(false);
                  }}
                >
                  Cancel Edit
                </Button>
                <Button
                  onClick={() => setIsEditing(false)}
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  Done Editing
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
