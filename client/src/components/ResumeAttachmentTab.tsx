import { Button } from "@/components/ui/button";
import { Download, Eye, FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface ResumeAttachmentTabProps {
  resumeUrl?: string | null;
  resumeKey?: string | null;
  resumeUploadedAt?: string | null;
  leadName?: string;
}

export function ResumeAttachmentTab({
  resumeUrl,
  resumeKey,
  resumeUploadedAt,
  leadName = "Lead",
}: ResumeAttachmentTabProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  if (!resumeUrl) {
    return (
      <div className="p-8 text-center">
        <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <p className="text-gray-500 text-sm">
          No resume uploaded for this lead
        </p>
      </div>
    );
  }

  const getFileName = () => {
    if (resumeKey) {
      // Extract filename from S3 key (format: resumes/{userId}/{timestamp}-{suffix}.{ext})
      const parts = resumeKey.split("/");
      return parts[parts.length - 1];
    }
    return `${leadName}_resume`;
  };

  const getFileExtension = () => {
    if (resumeKey) {
      const parts = resumeKey.split(".");
      return parts[parts.length - 1].toLowerCase();
    }
    return "pdf";
  };

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      const response = await fetch(resumeUrl);

      if (!response.ok) {
        throw new Error("Failed to download resume");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = getFileName();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Resume downloaded successfully");
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download resume");
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePreview = () => {
    try {
      const ext = getFileExtension();

      // For PDF and images, open directly in new tab
      if (["pdf", "jpg", "jpeg", "png", "gif"].includes(ext)) {
        window.open(resumeUrl, "_blank");
      } else {
        // For other formats (doc, docx, txt), open in new tab
        // The browser will handle it or prompt download
        window.open(resumeUrl, "_blank");
      }

      toast.success("Opening resume preview");
    } catch (error) {
      console.error("Preview error:", error);
      toast.error("Failed to open resume preview");
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Unknown date";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  const getFileSizeFromUrl = async () => {
    try {
      const response = await fetch(resumeUrl, { method: "HEAD" });
      const contentLength = response.headers.get("content-length");
      if (contentLength) {
        const bytes = parseInt(contentLength, 10);
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
      }
    } catch (error) {
      console.error("Error getting file size:", error);
    }
    return "Unknown size";
  };

  return (
    <div className="p-6 space-y-4">
      <div className="bg-gray-50 rounded-lg p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            <FileText className="w-8 h-8 text-blue-500 flex-shrink-0 mt-1" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm text-gray-900 truncate">
                {getFileName()}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Uploaded: {formatDate(resumeUploadedAt)}
              </p>
              <p className="text-xs text-gray-500">
                Type: {getFileExtension().toUpperCase()}
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handlePreview}
            className="flex-1"
          >
            <Eye className="w-4 h-4 mr-2" />
            Preview
          </Button>
          <Button
            size="sm"
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex-1"
          >
            <Download className="w-4 h-4 mr-2" />
            {isDownloading ? "Downloading..." : "Download"}
          </Button>
        </div>
      </div>

      <div className="text-xs text-gray-500 p-3 bg-blue-50 rounded-lg border border-blue-100">
        <p>
          💡 <strong>Tip:</strong> You can preview the resume directly or
          download it to your computer.
        </p>
      </div>
    </div>
  );
}
