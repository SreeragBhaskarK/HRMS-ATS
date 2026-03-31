import { useState, useRef, useCallback } from "react";
import * as XLSX from "xlsx";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Upload,
  FileSpreadsheet,
  Archive,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Download,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Info,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ColumnMapping {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  source?: string;
  stage?: string;
  status?: string;
  priority?: string;
  value?: string;
  notes?: string;
  assignedUsers?: string;
  resumeUrl?: string;
  resumeFileName?: string;
}

interface ImportResult {
  rowIndex: number;
  status: "success" | "failed" | "skipped";
  leadId?: number;
  name: string;
  email?: string;
  error?: string;
}

interface ImportSummary {
  total: number;
  success: number;
  failed: number;
  skipped: number;
  results: ImportResult[];
}

const FIELD_OPTIONS: {
  value: keyof ColumnMapping;
  label: string;
  required?: boolean;
}[] = [
  { value: "name", label: "Name", required: true },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "company", label: "Company" },
  { value: "source", label: "Source" },
  { value: "stage", label: "Stage (Pipeline)" },
  { value: "status", label: "Status (open/won/lost)" },
  { value: "priority", label: "Priority (low/medium/high)" },
  { value: "value", label: "Lead Value ($)" },
  { value: "notes", label: "Notes" },
  { value: "assignedUsers", label: "Assigned Users (comma-separated emails)" },
  { value: "resumeUrl", label: "Resume URL" },
  { value: "resumeFileName", label: "Resume File Name (for ZIP matching)" },
];

// ─── Component ────────────────────────────────────────────────────────────────
interface Props {
  open: boolean;
  onClose: () => void;
  onImportComplete?: () => void;
}

type Step = "upload" | "mapping" | "options" | "importing" | "results";

export default function ImportLeadsModal({
  open,
  onClose,
  onImportComplete,
}: Props) {
  const [step, setStep] = useState<Step>("upload");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [duplicateAction, setDuplicateAction] = useState<
    "skip" | "update" | "create"
  >("skip");
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setStep("upload");
    setCsvFile(null);
    setZipFile(null);
    setDetectedColumns([]);
    setMapping({});
    setDuplicateAction("skip");
    setImporting(false);
    setProgress(0);
    setSummary(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  // ── Parse file headers ──────────────────────────────────────────────────────
  const parseHeaders = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, {
          defval: "",
        });
        if (rows.length > 0) {
          const cols = Object.keys(rows[0]);
          setDetectedColumns(cols);
          // Auto-map obvious column names
          const autoMap: ColumnMapping = {};
          for (const col of cols) {
            const lower = col.toLowerCase().replace(/[^a-z]/g, "");
            if (
              lower.includes("name") &&
              !lower.includes("company") &&
              !lower.includes("file")
            )
              autoMap.name = col;
            else if (lower.includes("email")) autoMap.email = col;
            else if (lower.includes("phone") || lower.includes("mobile"))
              autoMap.phone = col;
            else if (lower.includes("company") || lower.includes("org"))
              autoMap.company = col;
            else if (lower.includes("source")) autoMap.source = col;
            else if (lower.includes("stage") || lower.includes("pipeline"))
              autoMap.stage = col;
            else if (lower.includes("status")) autoMap.status = col;
            else if (lower.includes("priority")) autoMap.priority = col;
            else if (lower.includes("value") || lower.includes("amount"))
              autoMap.value = col;
            else if (lower.includes("note")) autoMap.notes = col;
            else if (lower.includes("assigned") || lower.includes("recruiter"))
              autoMap.assignedUsers = col;
            else if (
              lower.includes("resumeurl") ||
              lower.includes("resume_url") ||
              lower.includes("fileurl")
            )
              autoMap.resumeUrl = col;
            else if (
              lower.includes("resumefile") ||
              lower.includes("resume_file") ||
              lower.includes("filename")
            )
              autoMap.resumeFileName = col;
          }
          setMapping(autoMap);
        }
      } catch {
        toast.error(
          "Failed to read file headers. Please check the file format."
        );
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleCsvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = [
      "text/csv",
      "application/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/octet-stream",
    ];
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["csv", "xlsx", "xls"].includes(ext ?? "")) {
      toast.error("Please upload a CSV or Excel (.xlsx/.xls) file.");
      return;
    }
    setCsvFile(file);
    parseHeaders(file);
  };

  const handleZipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".zip")) {
      toast.error("Please upload a ZIP file containing resume files.");
      return;
    }
    setZipFile(file);
    toast.success(`ZIP file selected: ${file.name}`);
  };

  // ── Run import ──────────────────────────────────────────────────────────────
  const runImport = async () => {
    if (!csvFile) return;
    if (!mapping.name) {
      toast.error("Please map the Name column before importing.");
      return;
    }

    setStep("importing");
    setImporting(true);
    setProgress(10);

    try {
      const formData = new FormData();
      formData.append("file", csvFile);
      if (zipFile) formData.append("zipFile", zipFile);
      formData.append("mapping", JSON.stringify(mapping));
      formData.append("duplicateAction", duplicateAction);

      setProgress(30);

      const resp = await fetch("/api/import/leads", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      setProgress(80);

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Import failed" }));
        throw new Error(err.error ?? "Import failed");
      }

      const data: ImportSummary = await resp.json();
      setProgress(100);
      setSummary(data);
      setStep("results");
      onImportComplete?.();

      if (data.failed === 0) {
        toast.success(`Import complete: ${data.success} leads imported`);
      } else {
        toast.warning(
          `Import done: ${data.success} success, ${data.failed} failed, ${data.skipped} skipped`
        );
      }
    } catch (err: any) {
      toast.error(err.message ?? "Import failed");
      setStep("options");
    } finally {
      setImporting(false);
    }
  };

  // ── Download error report ───────────────────────────────────────────────────
  const downloadErrorReport = () => {
    if (!summary) return;
    const failed = summary.results.filter(r => r.status !== "success");
    if (failed.length === 0) {
      toast.info("No errors to download.");
      return;
    }
    const rows = [["Row #", "Name", "Email", "Status", "Error"]];
    for (const r of failed) {
      rows.push([
        String(r.rowIndex),
        r.name,
        r.email ?? "",
        r.status,
        r.error ?? "",
      ]);
    }
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Errors");
    XLSX.writeFile(wb, "import-errors.csv");
  };

  // ── Download sample CSV ─────────────────────────────────────────────────────
  const downloadSample = () => {
    const rows = [
      [
        "name",
        "email",
        "phone",
        "company",
        "source",
        "stage",
        "status",
        "priority",
        "value",
        "notes",
        "assigned_users",
        "resume_url",
        "resume_file_name",
      ],
      [
        "John Doe",
        "john@example.com",
        "+1234567890",
        "Acme Corp",
        "Google",
        "New Lead",
        "open",
        "high",
        "5000",
        "Interested in our services",
        "recruiter@company.com",
        "https://example.com/resume.pdf",
        "john_doe_resume.pdf",
      ],
      [
        "Jane Smith",
        "jane@example.com",
        "+9876543210",
        "Tech Inc",
        "LinkedIn",
        "Interview Scheduled",
        "open",
        "medium",
        "8000",
        "Follow up next week",
        "",
        "",
        "jane_smith_resume.pdf",
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Leads");
    XLSX.writeFile(wb, "sample-leads-import.csv");
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <Dialog
      open={open}
      onOpenChange={v => {
        if (!v) handleClose();
      }}
    >
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet size={20} />
            Import Leads
          </DialogTitle>
        </DialogHeader>

        {/* Step: Upload */}
        {step === "upload" && (
          <div className="space-y-6">
            {/* CSV/XLSX Upload */}
            <div
              className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-green-400 hover:bg-green-50/30 transition-colors"
              onClick={() => csvInputRef.current?.click()}
            >
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={handleCsvChange}
              />
              {csvFile ? (
                <div className="flex flex-col items-center gap-2">
                  <CheckCircle2 className="text-green-500" size={36} />
                  <p className="font-medium text-green-700">{csvFile.name}</p>
                  <p className="text-sm text-gray-500">
                    {(csvFile.size / 1024).toFixed(1)} KB
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={e => {
                      e.stopPropagation();
                      setCsvFile(null);
                      setDetectedColumns([]);
                      setMapping({});
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Upload className="text-gray-400" size={36} />
                  <p className="font-medium text-gray-700">
                    Click to upload CSV or Excel file
                  </p>
                  <p className="text-sm text-gray-500">
                    Supported: .csv, .xlsx, .xls
                  </p>
                </div>
              )}
            </div>

            {/* ZIP Upload (optional) */}
            <div className="border rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Archive size={18} className="text-gray-600" />
                  <span className="font-medium text-sm">
                    Resume ZIP File (Optional)
                  </span>
                </div>
                {zipFile && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => setZipFile(null)}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <p className="text-xs text-gray-500 mb-3">
                Upload a ZIP containing resume files. They will be matched to
                leads by email or file name.
              </p>
              <input
                ref={zipInputRef}
                type="file"
                accept=".zip"
                className="hidden"
                onChange={handleZipChange}
              />
              {zipFile ? (
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle2 size={16} />
                  <span className="text-sm font-medium">{zipFile.name}</span>
                  <span className="text-xs text-gray-500">
                    ({(zipFile.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => zipInputRef.current?.click()}
                >
                  <Archive size={14} className="mr-1" /> Choose ZIP File
                </Button>
              )}
            </div>

            {/* Sample download */}
            <div
              className="flex items-center gap-2 text-sm text-green-600 cursor-pointer hover:underline"
              onClick={downloadSample}
            >
              <Download size={14} />
              Download sample CSV template
            </div>
          </div>
        )}

        {/* Step: Column Mapping */}
        {step === "mapping" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg text-sm text-green-700">
              <Info size={16} />
              <span>
                Map your CSV columns to lead fields. Columns are auto-detected
                from your file.
              </span>
            </div>
            <div className="text-sm text-gray-500 mb-2">
              Detected {detectedColumns.length} columns in your file.
            </div>
            <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-1">
              {FIELD_OPTIONS.map(field => (
                <div key={field.value} className="flex items-center gap-3">
                  <Label className="w-48 text-sm shrink-0">
                    {field.label}
                    {field.required && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </Label>
                  <Select
                    value={mapping[field.value] ?? "__none__"}
                    onValueChange={v =>
                      setMapping(prev => ({
                        ...prev,
                        [field.value]: v === "__none__" ? undefined : v,
                      }))
                    }
                  >
                    <SelectTrigger className="flex-1 h-8 text-sm">
                      <SelectValue placeholder="— Not mapped —" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— Not mapped —</SelectItem>
                      {detectedColumns.map(col => (
                        <SelectItem key={col} value={col}>
                          {col}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step: Options */}
        {step === "options" && (
          <div className="space-y-6">
            <div>
              <Label className="text-sm font-medium mb-2 block">
                Duplicate Handling
              </Label>
              <p className="text-xs text-gray-500 mb-3">
                When a lead with the same email or phone already exists:
              </p>
              <div className="grid grid-cols-3 gap-3">
                {(["skip", "update", "create"] as const).map(action => (
                  <button
                    key={action}
                    onClick={() => setDuplicateAction(action)}
                    className={`p-3 rounded-lg border-2 text-sm font-medium transition-colors ${
                      duplicateAction === action
                        ? "border-green-500 bg-green-50 text-green-700"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {action === "skip" && "⏭ Skip"}
                    {action === "update" && "✏️ Update"}
                    {action === "create" && "➕ Create Duplicate"}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                {duplicateAction === "skip" &&
                  "Duplicate leads will be skipped and counted in the report."}
                {duplicateAction === "update" &&
                  "Existing lead data will be overwritten with the imported values."}
                {duplicateAction === "create" &&
                  "A new lead will be created even if a duplicate exists."}
              </p>
            </div>

            {/* Summary of what will be imported */}
            <div className="p-4 bg-gray-50 rounded-lg text-sm space-y-1">
              <p className="font-medium text-gray-700 mb-2">Import Summary</p>
              <p className="text-gray-600">
                📄 File: <span className="font-medium">{csvFile?.name}</span>
              </p>
              {zipFile && (
                <p className="text-gray-600">
                  📦 ZIP: <span className="font-medium">{zipFile.name}</span>
                </p>
              )}
              <p className="text-gray-600">
                🗂 Mapped fields:{" "}
                <span className="font-medium">
                  {Object.values(mapping).filter(Boolean).length}
                </span>
              </p>
              <p className="text-gray-600">
                🔄 Duplicates:{" "}
                <span className="font-medium capitalize">
                  {duplicateAction}
                </span>
              </p>
            </div>
          </div>
        )}

        {/* Step: Importing */}
        {step === "importing" && (
          <div className="flex flex-col items-center justify-center py-12 gap-6">
            <Loader2 className="animate-spin text-green-600" size={48} />
            <div className="w-full space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Processing leads...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
            <p className="text-sm text-gray-500 text-center">
              Uploading file, parsing rows, matching resumes, and creating
              leads.
              <br />
              This may take a moment for large files.
            </p>
          </div>
        )}

        {/* Step: Results */}
        {step === "results" && summary && (
          <div className="space-y-4">
            {/* Summary cards */}
            <div className="grid grid-cols-4 gap-3">
              <div className="p-3 bg-gray-50 rounded-lg text-center">
                <p className="text-2xl font-bold text-gray-800">
                  {summary.total}
                </p>
                <p className="text-xs text-gray-500 mt-1">Total Rows</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg text-center">
                <p className="text-2xl font-bold text-green-700">
                  {summary.success}
                </p>
                <p className="text-xs text-green-600 mt-1">Success</p>
              </div>
              <div className="p-3 bg-red-50 rounded-lg text-center">
                <p className="text-2xl font-bold text-red-700">
                  {summary.failed}
                </p>
                <p className="text-xs text-red-600 mt-1">Failed</p>
              </div>
              <div className="p-3 bg-yellow-50 rounded-lg text-center">
                <p className="text-2xl font-bold text-yellow-700">
                  {summary.skipped}
                </p>
                <p className="text-xs text-yellow-600 mt-1">Skipped</p>
              </div>
            </div>

            {/* Error list */}
            {summary.results.filter(r => r.status !== "success").length > 0 && (
              <div className="border rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-red-50 border-b">
                  <span className="text-sm font-medium text-red-700">
                    {summary.results.filter(r => r.status !== "success").length}{" "}
                    rows need attention
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadErrorReport}
                    className="h-7 text-xs"
                  >
                    <Download size={12} className="mr-1" /> Download Error
                    Report
                  </Button>
                </div>
                <div className="max-h-48 overflow-y-auto">
                  {summary.results
                    .filter(r => r.status !== "success")
                    .slice(0, 50)
                    .map(r => (
                      <div
                        key={r.rowIndex}
                        className="flex items-start gap-3 px-4 py-2 border-b last:border-b-0 text-sm"
                      >
                        {r.status === "failed" ? (
                          <XCircle
                            size={16}
                            className="text-red-500 mt-0.5 shrink-0"
                          />
                        ) : (
                          <AlertCircle
                            size={16}
                            className="text-yellow-500 mt-0.5 shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <span className="font-medium">Row {r.rowIndex}:</span>{" "}
                          <span className="text-gray-700">
                            {r.name || "(unnamed)"}
                          </span>
                          {r.email && (
                            <span className="text-gray-400"> · {r.email}</span>
                          )}
                          {r.error && (
                            <p className="text-xs text-red-600 mt-0.5">
                              {r.error}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant={
                            r.status === "failed" ? "destructive" : "secondary"
                          }
                          className="text-xs shrink-0"
                        >
                          {r.status}
                        </Badge>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {summary.failed === 0 && summary.skipped === 0 && (
              <div className="flex items-center gap-2 p-4 bg-green-50 rounded-lg text-green-700">
                <CheckCircle2 size={20} />
                <span className="font-medium">
                  All {summary.success} leads imported successfully!
                </span>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <DialogFooter className="flex items-center justify-between gap-2 flex-row">
          <div className="flex gap-2">
            {step === "mapping" && (
              <Button variant="outline" onClick={() => setStep("upload")}>
                <ChevronLeft size={14} className="mr-1" /> Back
              </Button>
            )}
            {step === "options" && (
              <Button variant="outline" onClick={() => setStep("mapping")}>
                <ChevronLeft size={14} className="mr-1" /> Back
              </Button>
            )}
          </div>

          <div className="flex gap-2">
            {step !== "importing" && (
              <Button variant="outline" onClick={handleClose}>
                {step === "results" ? "Close" : "Cancel"}
              </Button>
            )}

            {step === "upload" && (
              <Button
                disabled={!csvFile}
                onClick={() => {
                  if (detectedColumns.length === 0) {
                    toast.error("No columns detected. Please check your file.");
                    return;
                  }
                  setStep("mapping");
                }}
              >
                Next: Map Columns <ChevronRight size={14} className="ml-1" />
              </Button>
            )}

            {step === "mapping" && (
              <Button
                disabled={!mapping.name}
                onClick={() => setStep("options")}
              >
                Next: Options <ChevronRight size={14} className="ml-1" />
              </Button>
            )}

            {step === "options" && (
              <Button onClick={runImport} disabled={importing}>
                {importing ? (
                  <Loader2 size={14} className="mr-1 animate-spin" />
                ) : (
                  <Upload size={14} className="mr-1" />
                )}
                Start Import
              </Button>
            )}

            {step === "results" && (
              <Button
                onClick={() => {
                  reset();
                  onImportComplete?.();
                }}
              >
                Import More
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
