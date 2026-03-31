import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { CRMLayout } from "@/components/CRMLayout";
import { TeamHierarchyDashboard } from "@/components/TeamHierarchyDashboard";
import { UserManagementTab } from "@/components/UserManagementTab";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Upload,
  Download,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";

export default function AdminTeamManagement() {
  const { user } = useAuth();
  const [isImporting, setIsImporting] = useState(false);
  const [selectedEditMember, setSelectedEditMember] = useState<any>(null);

  const handleDownloadTemplate = () => {
    // Create CSV template
    const template =
      "email,name,role,manager_email\nexample@company.com,John Doe,agent,manager@company.com";
    const blob = new Blob([template], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "team-assignment-template.csv";
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    toast.success("Template downloaded");
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const lines = text.split("\n").slice(1); // Skip header
      const assignments = [];

      for (const line of lines) {
        if (!line.trim()) continue;
        const [email, name, role, managerEmail] = line
          .split(",")
          .map(s => s.trim());
        if (email && role) {
          assignments.push({ email, name, role, managerEmail });
        }
      }

      // Call bulk assignment API
      const bulkMutation = trpc.teams.bulkAssignTeamMembers.useMutation();
      const result = await bulkMutation.mutateAsync({ assignments });

      if (result.success > 0) {
        toast.success(`Successfully assigned ${result.success} team members`);
      }
      if (result.failed > 0) {
        const errorMsg = result.errors
          .map(e => `${e.email}: ${e.error}`)
          .join("\n");
        toast.error(`Failed to assign ${result.failed} members:\n${errorMsg}`);
      }
    } catch (error) {
      toast.error("Failed to import file");
    } finally {
      setIsImporting(false);
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <CRMLayout>
        <div className="space-y-6">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You don't have permission to access team management. Only admins
              can manage team hierarchies.
            </AlertDescription>
          </Alert>
        </div>
      </CRMLayout>
    );
  }

  return (
    <CRMLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Team Management</h1>
          <p className="text-gray-600 mt-1">
            Manage organizational hierarchy and team assignments
          </p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="hierarchy" className="space-y-6">
          <TabsList>
            <TabsTrigger value="hierarchy">Team Hierarchy</TabsTrigger>
            <TabsTrigger value="bulk">Bulk Assignment</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
          </TabsList>

          {/* Team Hierarchy Tab */}
          <TabsContent value="hierarchy" className="space-y-6">
            <TeamHierarchyDashboard
              managerId={user.id}
              onEditMember={setSelectedEditMember}
            />
          </TabsContent>

          {/* Bulk Assignment Tab */}
          <TabsContent value="bulk" className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              {/* Download Template */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="h-5 w-5" />
                    Download Template
                  </CardTitle>
                  <CardDescription>
                    Get a CSV template to bulk assign team members
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">
                    The template includes columns for email, name, role, and
                    manager email. Fill it out and upload to bulk assign team
                    members.
                  </p>
                  <Button
                    onClick={handleDownloadTemplate}
                    variant="outline"
                    className="w-full gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Download CSV Template
                  </Button>
                </CardContent>
              </Card>

              {/* Upload File */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="h-5 w-5" />
                    Upload Assignments
                  </CardTitle>
                  <CardDescription>
                    Upload a CSV file to bulk assign team members
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleFileUpload}
                      disabled={isImporting}
                      className="block w-full text-sm text-gray-500
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-md file:border-0
                        file:text-sm file:font-semibold
                        file:bg-blue-50 file:text-blue-700
                        hover:file:bg-blue-100"
                    />
                    <p className="text-xs text-gray-500">
                      Supported format: CSV (comma-separated values)
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Instructions */}
            <Card>
              <CardHeader>
                <CardTitle>Instructions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">CSV Format:</h3>
                  <pre className="bg-gray-50 p-4 rounded text-sm overflow-x-auto">
                    {`email,name,role,manager_email
john@company.com,John Doe,agent,manager@company.com
jane@company.com,Jane Smith,team_lead,manager@company.com
bob@company.com,Bob Johnson,agent,jane@company.com`}
                  </pre>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Supported Roles:</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>
                      <strong>manager</strong> - Department head with full team
                      visibility
                    </li>
                    <li>
                      <strong>team_lead</strong> - Team supervisor managing
                      agents
                    </li>
                    <li>
                      <strong>agent</strong> - Team member (can only see their
                      own data)
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Notes:</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>
                      The manager_email must correspond to an existing user
                    </li>
                    <li>Duplicate emails will be skipped</li>
                    <li>Invalid roles will be ignored</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <UserManagementTab />
          </TabsContent>
        </Tabs>
      </div>
    </CRMLayout>
  );
}
