import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  X,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface BulkResumeUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type ModalStep = "upload" | "results" | "preview" | "creating";

export function BulkResumeUploadModal({
  isOpen,
  onClose,
  onSuccess,
}: BulkResumeUploadModalProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [step, setStep] = useState<ModalStep>("upload");
  const [results, setResults] = useState<any>(null);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const batchParseMutation = trpc.leads.batchParseResumes.useMutation({
    onSuccess: data => {
      setResults(data);
      setStep("results");
      toast.success(
        `Batch processing complete: ${data.successful} successful, ${data.failed} failed`
      );
    },
    onError: error => {
      toast.error(error.message || "Failed to process resumes");
      setStep("upload");
    },
  });

  const bulkCreateMutation = trpc.leads.bulkCreate.useMutation({
    onSuccess: data => {
      toast.success(`Successfully created ${data.createdCount} leads`);
      setStep("upload");
      setFiles([]);
      setResults(null);
      onSuccess();
      onClose();
    },
    onError: error => {
      toast.error(error.message || "Failed to create leads");
      setStep("preview");
    },
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    addFiles(droppedFiles);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    addFiles(selectedFiles);
  };

  const addFiles = (newFiles: File[]) => {
    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];

    const validFiles = newFiles.filter(file => {
      if (!validTypes.includes(file.type)) {
        toast.error(
          `${file.name} - Invalid file type. Use PDF, DOC, DOCX, or TXT`
        );
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} - File exceeds 10MB limit`);
        return false;
      }
      return true;
    });

    setFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleParse = async () => {
    if (files.length === 0) {
      toast.error("Please select at least one resume file");
      return;
    }

    const fileContents = await Promise.all(
      files.map(async file => {
        const reader = new FileReader();
        return new Promise<{
          fileContent: string;
          fileName: string;
          mimeType: string;
        }>(resolve => {
          reader.onload = e => {
            const content = e.target?.result as string;
            const base64Content = content.split(",")[1] || content;
            resolve({
              fileContent: base64Content,
              fileName: file.name,
              mimeType: file.type,
            });
          };
          reader.readAsDataURL(file);
        });
      })
    );

    await batchParseMutation.mutateAsync({ files: fileContents });
  };

  const handleCreateLeads = () => {
    if (results?.results) {
      const successfulResults = results.results.filter((r: any) => r.success);
      if (successfulResults.length === 0) {
        toast.error("No successful parses to create leads from");
        return;
      }
      setStep("preview");
    }
  };

  const handleConfirmAndCreate = async () => {
    if (results?.results) {
      const successfulResults = results.results.filter((r: any) => r.success);
      const leadsData = successfulResults.map((r: any) => ({
        ...r.parsedData,
        resumeUrl: r.resumeUrl,
        resumeKey: r.resumeKey,
        resumeUploadedAt: r.resumeUrl ? new Date() : undefined,
      }));

      setStep("creating");
      await bulkCreateMutation.mutateAsync({ leads: leadsData });
    }
  };

  const toggleExpanded = (fileName: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(fileName)) {
      newExpanded.delete(fileName);
    } else {
      newExpanded.add(fileName);
    }
    setExpandedItems(newExpanded);
  };

  const handleClose = () => {
    if (step !== "creating") {
      setFiles([]);
      setResults(null);
      setStep("upload");
      setExpandedItems(new Set());
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bulk Resume Upload</DialogTitle>
          <DialogDescription>
            {step === "upload" &&
              "Upload multiple resume files to parse and create leads in batch"}
            {step === "results" && "Review parsing results"}
            {step === "preview" && "Review leads to be created"}
            {step === "creating" && "Creating leads..."}
          </DialogDescription>
        </DialogHeader>

        {/* UPLOAD STEP */}
        {step === "upload" && (
          <div className="space-y-4">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                isDragging
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 bg-gray-50"
              }`}
            >
              <Upload className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p className="text-sm font-medium text-gray-700 mb-1">
                Drag and drop resume files here
              </p>
              <p className="text-xs text-gray-500 mb-3">or</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Click to browse
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleFileSelect}
                className="hidden"
              />
              <p className="text-xs text-gray-500 mt-3">
                Supported: PDF, DOC, DOCX, TXT (Max 10MB each)
              </p>
            </div>

            {files.length > 0 && (
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-3">
                  Selected Files ({files.length})
                </h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-gray-50 rounded"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      <button
                        onClick={() => removeFile(index)}
                        className="ml-2 p-1 hover:bg-gray-200 rounded"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleParse}
                disabled={files.length === 0 || batchParseMutation.isPending}
                className="flex-1"
              >
                {batchParseMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Parsing...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Parse Resumes
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* RESULTS STEP */}
        {step === "results" && results && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold text-gray-900">
                  {results.total}
                </p>
                <p className="text-xs text-gray-500">Total Files</p>
              </Card>
              <Card className="p-4 text-center bg-green-50 border-green-200">
                <p className="text-2xl font-bold text-green-600">
                  {results.successful}
                </p>
                <p className="text-xs text-green-700">Successful</p>
              </Card>
              <Card className="p-4 text-center bg-red-50 border-red-200">
                <p className="text-2xl font-bold text-red-600">
                  {results.failed}
                </p>
                <p className="text-xs text-red-700">Failed</p>
              </Card>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Parsing Progress</p>
              <Progress
                value={(results.successful / results.total) * 100}
                className="h-2"
              />
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              <p className="text-sm font-medium">Results</p>
              {results.results.map((result: any, index: number) => (
                <div
                  key={index}
                  className={`flex items-start gap-3 p-3 rounded border ${
                    result.success
                      ? "bg-green-50 border-green-200"
                      : "bg-red-50 border-red-200"
                  }`}
                >
                  {result.success ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {result.fileName}
                    </p>
                    {result.success ? (
                      <p className="text-xs text-green-700">
                        Parsed: {Object.keys(result.parsedData || {}).length}{" "}
                        fields extracted
                      </p>
                    ) : (
                      <p className="text-xs text-red-700">{result.error}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1"
              >
                Close
              </Button>
              <Button
                onClick={handleCreateLeads}
                disabled={results.successful === 0}
                className="flex-1"
              >
                Review & Create {results.successful} Leads
              </Button>
            </div>
          </div>
        )}

        {/* PREVIEW STEP */}
        {step === "preview" && results && (
          <div className="space-y-4">
            <Card className="p-4 bg-blue-50 border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>Review Summary:</strong> You are about to create{" "}
                {results.results.filter((r: any) => r.success).length} leads
                from the parsed resumes. Review the data below before
                confirming.
              </p>
            </Card>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              <p className="text-sm font-medium">Leads to Create</p>
              {results.results
                .filter((r: any) => r.success)
                .map((result: any) => (
                  <Card
                    key={result.fileName}
                    className="p-3 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => toggleExpanded(result.fileName)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {result.parsedData?.name || "Unknown"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {result.fileName}
                        </p>
                      </div>
                      {expandedItems.has(result.fileName) ? (
                        <ChevronUp className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      )}
                    </div>

                    {expandedItems.has(result.fileName) && (
                      <div className="mt-3 pt-3 border-t space-y-2">
                        {Object.entries(result.parsedData || {})
                          .filter(([, v]) => v)
                          .map(([key, value]) => (
                            <div key={key} className="text-xs">
                              <span className="font-medium text-gray-700">
                                {key}:
                              </span>
                              <span className="text-gray-600 ml-2">
                                {String(value).substring(0, 100)}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </Card>
                ))}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep("results")}
                className="flex-1"
              >
                Back
              </Button>
              <Button onClick={handleConfirmAndCreate} className="flex-1">
                Confirm & Create Leads
              </Button>
            </div>
          </div>
        )}

        {/* CREATING STEP */}
        {step === "creating" && (
          <div className="space-y-4 py-8 text-center">
            <Loader2 className="w-12 h-12 mx-auto animate-spin text-blue-600" />
            <p className="text-sm font-medium">Creating leads...</p>
            <p className="text-xs text-gray-500">
              Please wait while we create the leads from parsed resumes.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
