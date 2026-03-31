import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import {
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

interface ParsedResume {
  id: string;
  filename: string;
  status: "pending" | "parsing" | "success" | "error";
  progress: number;
  data?: {
    name?: string;
    email?: string;
    phone?: string;
    currentTitle?: string;
    currentCompany?: string;
    yearsExperience?: number;
    location?: string;
    expectedSalary?: string;
    availability?: string;
    skills?: string[];
    education?: string;
    certifications?: string[];
  };
  error?: string;
}

export function BulkResumeParser() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [resumes, setResumes] = useState<ParsedResume[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [createCandidatesMode, setCreateCandidatesMode] = useState(false);
  const [showMapping, setShowMapping] = useState(false);

  const createCandidateMutation = trpc.ats.createCandidate.useMutation({
    onSuccess: () => {
      // Don't show toast here, we'll show it after all candidates are created
    },
    onError: (err: any) => {
      toast.error(`Failed to create candidate: ${err.message}`);
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const totalFiles = files.length + selectedFiles.length;

    if (totalFiles > 100) {
      toast.error("Maximum 100 files allowed");
      return;
    }

    const validFiles = selectedFiles.filter(f => {
      const ext = f.name.split(".").pop()?.toLowerCase();
      if (!["pdf", "doc", "docx", "txt"].includes(ext || "")) {
        toast.error(`${f.name} - Invalid format. Use PDF, DOC, DOCX, or TXT`);
        return false;
      }
      if (f.size > 10 * 1024 * 1024) {
        toast.error(`${f.name} - File too large (max 10MB)`);
        return false;
      }
      return true;
    });

    setFiles([...files, ...validFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDragDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFileSelect({ target: { files: droppedFiles as any } } as any);
  };

  const handleParse = async () => {
    if (files.length === 0) {
      toast.error("No files selected");
      return;
    }

    setIsParsing(true);
    const initialResumes: ParsedResume[] = files.map((f, i) => ({
      id: `${i}-${Date.now()}`,
      filename: f.name,
      status: "pending",
      progress: 0,
    }));
    setResumes(initialResumes);

    try {
      // Convert files to base64 for API transmission
      const fileData = await Promise.all(
        files.map(async file => {
          const buffer = await file.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = "";
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);
          return {
            filename: file.name,
            content: base64,
            mimeType: file.type,
          };
        })
      );

      // Call backend to parse resumes in parallel
      const response = await fetch("/api/resumes/parse-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: fileData }),
      });

      if (!response.ok) {
        throw new Error("Failed to parse resumes");
      }

      const results = await response.json();

      // Update resume states with results
      setResumes(prev =>
        prev.map((resume, idx) => {
          const result = results[idx] as any;
          return {
            ...resume,
            status: result.success ? "success" : "error",
            progress: 100,
            data: result.data,
            error: result.error,
          };
        })
      );

      const successCount = results.filter((r: any) => r.success).length;
      toast.success(`Parsed ${successCount}/${files.length} resumes`);
      setCreateCandidatesMode(true);
    } catch (err) {
      toast.error("Parsing failed. Please try again.");
      setResumes(prev =>
        prev.map(r => ({
          ...r,
          status: "error",
          error: "Parsing failed",
        }))
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleCreateCandidates = async () => {
    const validResumes = resumes.filter(r => r.status === "success" && r.data);

    if (validResumes.length === 0) {
      toast.error("No valid resumes to create candidates from");
      return;
    }

    // Create candidates one by one
    let successCount = 0;
    for (const r of validResumes) {
      // Validate that we have at least a name
      const candidateName =
        r.data?.name?.trim() || r.filename.replace(/\.[^/.]+$/, "").trim();

      if (!candidateName) {
        toast.error(`Skipped ${r.filename} - No name found`);
        continue;
      }

      try {
        await createCandidateMutation.mutateAsync({
          fullName: candidateName,
          email: r.data?.email?.trim() || undefined,
          phone: r.data?.phone?.trim() || undefined,
          currentTitle: r.data?.currentTitle?.trim() || undefined,
          currentCompany: r.data?.currentCompany?.trim() || undefined,
          yearsExperience: r.data?.yearsExperience || undefined,
          location: r.data?.location?.trim() || undefined,
          expectedSalary: r.data?.expectedSalary
            ? parseFloat(r.data.expectedSalary.toString())
            : undefined,
          availability: r.data?.availability?.trim() || undefined,
          skills: r.data?.skills || [],
          degree: r.data?.education?.split(",")[0]?.trim() || undefined,
          university: r.data?.education?.split(",")[1]?.trim() || undefined,
          screeningNotes: `Parsed from resume: ${r.filename}\n\nCertifications: ${r.data?.certifications?.join(", ") || "N/A"}`,
          source: "resume_upload",
        } as any);
        successCount++;
      } catch (err) {
        console.error(`Failed to create candidate from ${r.filename}:`, err);
      }
    }

    toast.success(`Created ${successCount} candidates from parsed resumes`);
    setResumes([]);
    setFiles([]);
    setCreateCandidatesMode(false);
  };

  const removeFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const removeResume = (id: string) => {
    setResumes(prev => prev.filter(r => r.id !== id));
  };

  const successCount = resumes.filter(r => r.status === "success").length;
  const errorCount = resumes.filter(r => r.status === "error").length;

  return (
    <div className="space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
      {/* Mapping Configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">
              Field Mapping Configuration
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMapping(!showMapping)}
            >
              {showMapping ? "Hide" : "Show"} Mapping
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Configure how resume fields map to candidate fields
          </p>
        </CardHeader>
        {showMapping && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">Name Field</Label>
                <p className="text-xs text-gray-600 mt-1">
                  Extracted from: name
                </p>
              </div>
              <div>
                <Label className="text-sm">Email Field</Label>
                <p className="text-xs text-gray-600 mt-1">
                  Extracted from: email
                </p>
              </div>
              <div>
                <Label className="text-sm">Phone Field</Label>
                <p className="text-xs text-gray-600 mt-1">
                  Extracted from: phone
                </p>
              </div>
              <div>
                <Label className="text-sm">Skills Field</Label>
                <p className="text-xs text-gray-600 mt-1">
                  Extracted from: skills
                </p>
              </div>
            </div>
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
              <p className="font-medium">✓ Mapping is configured</p>
              <p className="text-xs mt-1">
                Resume data will be extracted and mapped to candidate fields
                during parsing.
              </p>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Bulk Resume Parser</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Upload up to 100 resumes to extract data and create candidate
            profiles
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Drag-Drop Zone */}
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={handleDragDrop}
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-green-500 hover:bg-green-50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
            <p className="font-medium text-gray-900">
              Drag & drop resumes here
            </p>
            <p className="text-sm text-gray-600 mt-1">
              or click to browse (PDF, DOC, DOCX, TXT up to 10MB each)
            </p>
            <p className="text-xs text-gray-500 mt-2">Max 100 files</p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.txt"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Selected Files */}
          {files.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">
                Selected Files ({files.length}/100)
              </p>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {files.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-gray-50 p-2 rounded"
                  >
                    <span className="text-sm text-gray-700">{file.name}</span>
                    <button
                      onClick={() => removeFile(idx)}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Parse Button */}
          <Button
            onClick={handleParse}
            disabled={isParsing || files.length === 0}
            className="w-full"
          >
            {isParsing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Parse Resumes
          </Button>
        </CardContent>
      </Card>

      {/* Parse Results */}
      {resumes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Parse Results</CardTitle>
            <div className="flex gap-4 mt-2">
              <Badge variant="outline" className="bg-green-50">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Success: {successCount}
              </Badge>
              {errorCount > 0 && (
                <Badge variant="outline" className="bg-red-50">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  Error: {errorCount}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ScrollArea className="h-64 border rounded-lg p-4">
              <div className="space-y-3">
                {resumes.map(resume => (
                  <div
                    key={resume.id}
                    className="flex items-start justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <FileText size={16} className="text-gray-600" />
                        <span className="font-medium text-sm">
                          {resume.filename}
                        </span>
                        {resume.status === "success" && (
                          <CheckCircle2 size={16} className="text-green-600" />
                        )}
                        {resume.status === "error" && (
                          <AlertCircle size={16} className="text-red-600" />
                        )}
                      </div>
                      {resume.data && (
                        <div className="mt-2 text-xs text-gray-600 space-y-1">
                          <p>
                            <strong>Name:</strong> {resume.data.name || "N/A"}
                          </p>
                          <p>
                            <strong>Email:</strong> {resume.data.email || "N/A"}
                          </p>
                          <p>
                            <strong>Phone:</strong> {resume.data.phone || "N/A"}
                          </p>
                          <p>
                            <strong>Skills:</strong>{" "}
                            {resume.data.skills?.join(", ") || "N/A"}
                          </p>
                        </div>
                      )}
                      {resume.error && (
                        <p className="text-xs text-red-600 mt-2">
                          {resume.error}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeResume(resume.id)}
                      className="text-gray-400 hover:text-red-500 ml-2"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </ScrollArea>

            {createCandidatesMode && successCount > 0 && (
              <div className="mt-4 pt-4 border-t">
                <Button
                  onClick={handleCreateCandidates}
                  disabled={
                    createCandidateMutation.isPending || successCount === 0
                  }
                  className="w-full"
                >
                  {createCandidateMutation.isPending && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  Create Candidates from Parsed Data ({successCount})
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
