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
import { X, Upload, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ResumeParseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onParsed: (data: any) => void;
}

export function ResumeParseModal({
  isOpen,
  onClose,
  onParsed,
}: ResumeParseModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseResumeMutation = trpc.leads.parseResume.useMutation({
    onSuccess: data => {
      toast.success(
        "Resume Parsed Successfully! Preview the extracted data and create the lead."
      );
      onParsed(data);
      onClose();
    },
    onError: error => {
      toast.error(
        error.message || "Failed to parse the resume. Please try again."
      );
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
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      handleFileSelect(droppedFiles[0]);
    }
  };

  const handleFileSelect = (selectedFile: File) => {
    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];
    if (!validTypes.includes(selectedFile.type)) {
      toast.error(
        "Invalid File Type. Please upload a PDF, DOC, DOCX, or TXT file."
      );
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("File Too Large. Please upload a file smaller than 10MB.");
      return;
    }

    setFile(selectedFile);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleParse = async () => {
    if (!file) {
      toast.error("No File Selected. Please select a resume file to parse.");
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = async e => {
        const content = e.target?.result as string;
        const base64Content = content.split(",")[1] || content;

        parseResumeMutation.mutate({
          fileContent: base64Content,
          fileName: file.name,
          mimeType: file.type,
        });
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error("Error Reading File. Failed to read the resume file.");
    }
  };

  const handleClose = () => {
    setFile(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Parse Resume</DialogTitle>
          <DialogDescription>
            Upload a resume file to automatically extract candidate information
            and create a lead.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* File Upload Area */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging
                ? "border-teal-500 bg-teal-50"
                : "border-gray-300 bg-gray-50 hover:border-gray-400"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleFileInputChange}
              className="hidden"
            />

            {!file ? (
              <div className="space-y-3">
                <Upload className="h-12 w-12 mx-auto text-gray-400" />
                <div>
                  <p className="text-lg font-medium text-gray-900">
                    Drag and drop your resume here
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    or{" "}
                    <button
                      onClick={handleUploadClick}
                      className="text-teal-600 hover:text-teal-700 font-medium"
                    >
                      click to browse
                    </button>
                  </p>
                </div>
                <p className="text-xs text-gray-500">
                  Supported formats: PDF, DOC, DOCX, TXT (Max 10MB)
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <CheckCircle2 className="h-12 w-12 mx-auto text-green-500" />
                <div>
                  <p className="text-lg font-medium text-gray-900">
                    {file.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
                <button
                  onClick={handleUploadClick}
                  className="text-teal-600 hover:text-teal-700 font-medium text-sm"
                >
                  Change file
                </button>
              </div>
            )}
          </div>

          {/* Info Box */}
          <Card className="p-4 bg-blue-50 border-blue-200">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">How it works:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Upload your resume file</li>
                  <li>Our AI will extract candidate information</li>
                  <li>Review the extracted data in the next step</li>
                  <li>Confirm to create the lead</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={parseResumeMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleParse}
              disabled={!file || parseResumeMutation.isPending}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {parseResumeMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Parsing...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Parse Resume
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
