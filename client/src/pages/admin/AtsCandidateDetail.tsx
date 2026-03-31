import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { ArrowLeft, Edit2, Trash2, Download } from "lucide-react";

export default function AtsCandidateDetail() {
  const params = useParams();
  const [, navigate] = useLocation();
  const candidateId = params.id ? parseInt(params.id) : null;
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");

  // Fetch candidate details
  const { data: candidate, isLoading } = trpc.ats.getCandidate.useQuery(
    { id: candidateId! },
    { enabled: !!candidateId }
  );

  // Update candidate mutation
  const updateMutation = trpc.ats.updateCandidate.useMutation({
    onSuccess: () => {
      toast.success("Candidate updated successfully");
      setIsEditing(false);
    },
    onError: error => {
      toast.error(error.message || "Failed to update candidate");
    },
  });

  // Delete candidate mutation
  const deleteMutation = trpc.ats.deleteCandidate.useMutation({
    onSuccess: () => {
      toast.success("Candidate deleted successfully");
      navigate("/admin/ats/candidates");
    },
    onError: error => {
      toast.error(error.message || "Failed to delete candidate");
    },
  });

  // Convert to lead mutation
  const convertMutation = trpc.ats.convertToLead.useMutation({
    onSuccess: () => {
      toast.success("Candidate converted to lead successfully");
      navigate("/admin/leads");
    },
    onError: error => {
      toast.error(error.message || "Failed to convert to lead");
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="p-6">
        <p className="text-red-500">Candidate not found</p>
      </div>
    );
  }

  const handleStatusChange = (newStatus: string) => {
    updateMutation.mutate({
      id: candidateId!,
      status: newStatus as any,
    });
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this candidate?")) {
      deleteMutation.mutate({ id: candidateId! });
    }
  };

  const handleConvertToLead = () => {
    if (confirm("Convert this candidate to a lead?")) {
      convertMutation.mutate({ candidateId: candidateId! });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="p-6 max-w-7xl mx-auto">
          <button
            onClick={() => navigate("/admin/ats/candidates")}
            className="flex items-center text-green-600 hover:text-green-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Candidates
          </button>

          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900">
                {candidate.candidate.fullName}
              </h1>
              <p className="text-gray-600 mt-1">
                {candidate.candidate.currentTitle || "Job Title"} •{" "}
                {candidate.candidate.email} • {candidate.candidate.phone}
              </p>
            </div>

            <div className="flex gap-2">
              <Select
                value={candidate.candidate.status}
                onValueChange={handleStatusChange}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="screening">Screening</SelectItem>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="offer">Offer</SelectItem>
                  <SelectItem value="hired">Hired</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>

              <Button
                onClick={() => setIsEditing(!isEditing)}
                variant="outline"
                className="gap-2"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </Button>

              <Button
                onClick={handleConvertToLead}
                className="bg-green-600 hover:bg-green-700"
              >
                Convert to Lead
              </Button>

              <Button
                onClick={handleDelete}
                variant="destructive"
                className="gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="resume">Resume</TabsTrigger>
            <TabsTrigger value="interview">Interview</TabsTrigger>
            <TabsTrigger value="offer">Offer</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6 mt-6">
            <div className="grid grid-cols-2 gap-6">
              {/* Personal Information */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  Personal Information
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Name
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.fullName}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Email
                    </label>
                    <p className="text-gray-900">{candidate.candidate.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Phone
                    </label>
                    <p className="text-gray-900">{candidate.candidate.phone}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Location
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.location || "Not specified"}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Professional Information */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  Professional Information
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Current Title
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.currentTitle || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Company
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.currentCompany || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Experience
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.yearsExperience || 0} years
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Salary Expectation
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.expectedSalary
                        ? `$${Number(candidate.candidate.expectedSalary).toLocaleString()}`
                        : "Not specified"}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Education */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Education</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Degree
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.degree || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      University
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.university || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Graduation Year
                    </label>
                    <p className="text-gray-900">
                      {candidate.candidate.graduationYear || "Not specified"}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Skills */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {candidate.candidate.skills &&
                  candidate.candidate.skills.length > 0 ? (
                    candidate.candidate.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-gray-600">No skills specified</p>
                  )}
                </div>
              </Card>
            </div>

            {/* Internal Notes */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Internal Notes</h3>
              {isEditing ? (
                <Textarea
                  placeholder="Add internal notes..."
                  defaultValue={candidate.candidate.internalNotes || ""}
                  className="min-h-32"
                  onChange={e => {
                    // Handle note updates
                  }}
                />
              ) : (
                <p className="text-gray-700 whitespace-pre-wrap">
                  {candidate.candidate.internalNotes || "No notes yet"}
                </p>
              )}
            </Card>
          </TabsContent>

          {/* Resume Tab */}
          <TabsContent value="resume" className="mt-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Resume</h3>
              <p className="text-gray-600">
                Resume file: {candidate.candidate.resumeKey || "Not available"}
              </p>
              {candidate.candidate.resumeUrl && (
                <a
                  href={candidate.candidate.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-green-600 hover:underline mt-2 inline-block"
                >
                  Download Resume
                </a>
              )}
            </Card>
          </TabsContent>

          {/* Interview Tab */}
          <TabsContent value="interview" className="mt-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Interview Notes</h3>
              <Textarea
                placeholder="Add interview notes..."
                defaultValue={candidate.candidate.screeningNotes || ""}
                className="min-h-32"
              />
              <Button className="mt-4">Save Notes</Button>
            </Card>
          </TabsContent>

          {/* Offer Tab */}
          <TabsContent value="offer" className="mt-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Offer Details</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">
                    Candidate Status
                  </label>
                  <Select defaultValue={candidate.candidate.status}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="screening">Screening</SelectItem>
                      <SelectItem value="interview">Interview</SelectItem>
                      <SelectItem value="offer">Offer</SelectItem>
                      <SelectItem value="onboarding">Onboarding</SelectItem>
                      <SelectItem value="converted">Converted</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button>Save Status</Button>
              </div>
            </Card>
          </TabsContent>

          {/* Activity Tab */}
          <TabsContent value="activity" className="mt-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Activity Timeline</h3>
              <div className="space-y-4">
                <p className="text-gray-600">
                  Activity history will be displayed here
                </p>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
