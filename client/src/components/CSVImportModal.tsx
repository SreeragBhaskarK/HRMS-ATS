import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle2, Upload } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface CSVImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface ParsedUser {
  name: string;
  email: string;
  role: string;
  department?: string;
  managerId?: number;
  teamLeadId?: number;
}

export function CSVImportModal({
  isOpen,
  onClose,
  onSuccess,
}: CSVImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedUsers, setParsedUsers] = useState<ParsedUser[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const importUsersMutation = trpc.users.bulkImportCSV.useMutation();

  const parseCSV = (fileContent: string) => {
    const lines = fileContent.split("\n").filter(line => line.trim());
    if (lines.length < 2) {
      setErrors(["CSV file must contain header and at least one data row"]);
      return;
    }

    const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
    const requiredHeaders = ["name", "email", "role"];
    const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));

    if (missingHeaders.length > 0) {
      setErrors([`Missing required columns: ${missingHeaders.join(", ")}`]);
      return;
    }

    const users: ParsedUser[] = [];
    const parseErrors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map(v => v.trim());
      const row: Record<string, string> = {};

      headers.forEach((header, index) => {
        row[header] = values[index] || "";
      });

      // Validate required fields
      if (!row.name || !row.email || !row.role) {
        parseErrors.push(
          `Row ${i + 1}: Missing required fields (name, email, role)`
        );
        continue;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(row.email)) {
        parseErrors.push(`Row ${i + 1}: Invalid email format: ${row.email}`);
        continue;
      }

      // Validate role
      const validRoles = [
        "admin",
        "staff",
        "trainer",
        "customer",
        "manager",
        "team_lead",
        "agent",
      ];
      if (!validRoles.includes(row.role.toLowerCase())) {
        parseErrors.push(`Row ${i + 1}: Invalid role: ${row.role}`);
        continue;
      }

      users.push({
        name: row.name,
        email: row.email,
        role: row.role.toLowerCase(),
        department: row.department || undefined,
        managerId: row.managerid ? parseInt(row.managerid) : undefined,
        teamLeadId: row.teamleadid ? parseInt(row.teamleadid) : undefined,
      });
    }

    if (parseErrors.length > 0) {
      setErrors(parseErrors);
    }

    setParsedUsers(users);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith(".csv")) {
      setErrors(["Please select a CSV file"]);
      setFile(null);
      setParsedUsers([]);
      return;
    }

    setFile(selectedFile);
    setErrors([]);

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      parseCSV(content);
    };
    reader.readAsText(selectedFile);
  };

  const handleImport = async () => {
    if (parsedUsers.length === 0) {
      toast.error("No valid users to import");
      return;
    }

    setIsProcessing(true);
    try {
      const result = await importUsersMutation.mutateAsync({
        users: parsedUsers,
      });

      toast.success(
        `Successfully imported ${result.successCount} users. ${result.failureCount > 0 ? `${result.failureCount} failed.` : ""}`
      );

      setFile(null);
      setParsedUsers([]);
      setErrors([]);
      onClose();
      onSuccess?.();
    } catch (error) {
      toast.error((error as Error).message || "Failed to import users");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import Users from CSV</DialogTitle>
          <DialogDescription>
            Upload a CSV file with columns: name, email, role, department
            (optional), managerId (optional), teamLeadId (optional)
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* File Upload */}
          <div className="border-2 border-dashed rounded-lg p-6 text-center">
            <Input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
              id="csv-file"
            />
            <Label
              htmlFor="csv-file"
              className="cursor-pointer flex flex-col items-center gap-2"
            >
              <Upload className="w-8 h-8 text-muted-foreground" />
              <span className="text-sm font-medium">
                Click to upload CSV file
              </span>
              <span className="text-xs text-muted-foreground">
                or drag and drop
              </span>
            </Label>
          </div>

          {file && (
            <div className="text-sm text-green-600 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              File selected: {file.name}
            </div>
          )}

          {/* Errors */}
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-red-900 mb-2">
                    Import Errors
                  </h4>
                  <ul className="text-sm text-red-800 space-y-1">
                    {errors.map((error, idx) => (
                      <li key={idx}>• {error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Preview */}
          {parsedUsers.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2">
                Preview ({parsedUsers.length} users)
              </h4>
              <div className="max-h-64 overflow-y-auto border rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-muted sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Name</th>
                      <th className="px-3 py-2 text-left font-medium">Email</th>
                      <th className="px-3 py-2 text-left font-medium">Role</th>
                      <th className="px-3 py-2 text-left font-medium">
                        Department
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedUsers.map((user, idx) => (
                      <tr key={idx} className="border-t hover:bg-muted/50">
                        <td className="px-3 py-2">{user.name}</td>
                        <td className="px-3 py-2">{user.email}</td>
                        <td className="px-3 py-2">
                          <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            {user.role}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {user.department || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={parsedUsers.length === 0 || isProcessing}
            loading={isProcessing}
          >
            Import {parsedUsers.length > 0 && `(${parsedUsers.length})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
