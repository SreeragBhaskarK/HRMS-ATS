import { useState, useMemo, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { LeadDetailModal } from "@/components/LeadDetailModal";
import LeadEditModal from "@/components/LeadEditModal";
import { ResumeParseModal } from "@/components/ResumeParseModal";
import { ResumePreviewModal } from "@/components/ResumePreviewModal";
import { BulkResumeUploadModal } from "@/components/BulkResumeUploadModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
  Search,
  Plus,
  Download,
  MessageSquare,
  Upload,
  RotateCcw,
  Settings2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { toast } from "sonner";

const ITEMS_PER_PAGE = 25;

type FilterOperator = "AND" | "OR";
type FilterField = "name" | "status" | "addedBy" | "email" | "phone";

interface FilterConfig {
  name: string;
  status: string;
  addedBy: string;
  email: string;
  phone: string;
  nameOp: FilterOperator;
  statusOp: FilterOperator;
  addedByOp: FilterOperator;
  emailOp: FilterOperator;
  phoneOp: FilterOperator;
}

interface VisibleFilters {
  name: boolean;
  status: boolean;
  addedBy: boolean;
  email: boolean;
  phone: boolean;
}

const CATEGORIES = [
  { id: 1, name: "Pipeline", color: "text-blue-600" },
  { id: 2, name: "Onboarded", color: "text-purple-600" },
  { id: 3, name: "Backout", color: "text-red-600" },
  { id: 4, name: "Placed", color: "text-green-600" },
];

export default function AdminLeads() {
  const { data: leads = [], isLoading, error } = trpc.leads.list.useQuery({});
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<string>("Pipeline");

  // Debug logging
  useEffect(() => {
    console.log(
      "[AdminLeads] Component mounted. Leads:",
      leads.length,
      "Loading:",
      isLoading,
      "Error:",
      error
    );
  }, [leads, isLoading, error]);
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(true);
  const [showFilterFields, setShowFilterFields] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Filter state
  const [filters, setFilters] = useState<FilterConfig>({
    name: "",
    status: "",
    addedBy: "",
    email: "",
    phone: "",
    nameOp: "AND",
    statusOp: "AND",
    addedByOp: "AND",
    emailOp: "AND",
    phoneOp: "AND",
  });

  // Visible filters
  const [visibleFilters, setVisibleFilters] = useState<VisibleFilters>({
    name: true,
    status: true,
    addedBy: true,
    email: true,
    phone: true,
  });

  // Column visibility
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    new Set([
      "name",
      "company",
      "phone",
      "assigned",
      "status",
      "lastContact",
      "created",
    ])
  );

  // Get leads count by category
  const getLeadsCountByCategory = (categoryName: string) => {
    // Since leads don't have categoryId yet, we'll use a simple mapping
    // Pipeline: leads with status "open"
    // Onboarded: leads with status "won"
    // Backout: leads with status "lost"
    // Placed: other leads
    const categoryMapping: { [key: string]: string[] } = {
      Pipeline: ["open"],
      Onboarded: ["won"],
      Backout: ["lost"],
      Placed: [],
    };

    if (categoryName === "Placed") {
      return leads.filter(
        l => !["open", "won", "lost"].includes(l.status || "")
      ).length;
    }

    const statuses = categoryMapping[categoryName] || [];
    return leads.filter(l => statuses.includes(l.status || "")).length;
  };

  // Filter leads based on all filter criteria AND selected category
  const filteredLeads = useMemo(() => {
    let categoryFilteredLeads = leads;

    // Apply category filter
    const categoryMapping: { [key: string]: string[] } = {
      Pipeline: ["open"],
      Onboarded: ["won"],
      Backout: ["lost"],
      Placed: [],
    };

    if (selectedCategory === "Placed") {
      categoryFilteredLeads = leads.filter(
        l => !["open", "won", "lost"].includes(l.status || "")
      );
    } else {
      const statuses = categoryMapping[selectedCategory] || [];
      categoryFilteredLeads = leads.filter(l =>
        statuses.includes(l.status || "")
      );
    }

    // Then apply other filters
    return categoryFilteredLeads.filter(lead => {
      const conditions: boolean[] = [];

      // Name filter
      if (filters.name) {
        const matches = lead.name
          ?.toLowerCase()
          .includes(filters.name.toLowerCase());
        conditions.push(matches || false);
      }

      // Status filter
      if (filters.status) {
        const matches = lead.status === filters.status;
        conditions.push(matches);
      }

      // Added By filter
      if (filters.addedBy) {
        const assignedToName =
          typeof lead.assignedTo === "object"
            ? lead.assignedTo?.name
            : lead.assignedTo;
        const matches = assignedToName
          ?.toLowerCase()
          .includes(filters.addedBy.toLowerCase());
        conditions.push(matches || false);
      }

      // Email filter
      if (filters.email) {
        const matches = lead.email
          ?.toLowerCase()
          .includes(filters.email.toLowerCase());
        conditions.push(matches || false);
      }

      // Phone filter
      if (filters.phone) {
        const matches = lead.phone?.includes(filters.phone);
        conditions.push(matches || false);
      }

      // If no filters applied, include the lead
      if (conditions.length === 0) return true;

      // Apply AND/OR logic (simplified: all conditions must be true for AND)
      return conditions.every(c => c === true);
    });
  }, [leads, filters, selectedCategory]);

  // Pagination
  const totalPages = Math.ceil(filteredLeads.length / ITEMS_PER_PAGE);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedLeads = filteredLeads.slice(
    startIdx,
    startIdx + ITEMS_PER_PAGE
  );

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedLeads(new Set(paginatedLeads.map(lead => lead.id)));
    } else {
      setSelectedLeads(new Set());
    }
  };

  const handleSelectLead = (leadId: string, checked: boolean) => {
    const newSelected = new Set(selectedLeads);
    if (checked) {
      newSelected.add(leadId);
    } else {
      newSelected.delete(leadId);
    }
    setSelectedLeads(newSelected);
  };

  const handleResetFilters = () => {
    setFilters({
      name: "",
      status: "",
      addedBy: "",
      email: "",
      phone: "",
      nameOp: "AND",
      statusOp: "AND",
      addedByOp: "AND",
      emailOp: "AND",
      phoneOp: "AND",
    });
    setSelectedCategory("Pipeline");
    setCurrentPage(1);
    toast.success("Filters reset");
  };

  const handleSearch = () => {
    setCurrentPage(1);
    const activeFilters = Object.entries(filters).filter(
      ([key, value]) => !key.endsWith("Op") && value
    );
    if (activeFilters.length === 0) {
      toast.info("No filters applied");
    } else {
      toast.success(`Searching with ${activeFilters.length} filter(s)`);
    }
  };

  const handleExport = () => {
    if (filteredLeads.length === 0) {
      toast.error("No leads to export");
      return;
    }

    const headers = [
      "Name",
      "Email",
      "Phone",
      "Company",
      "Status",
      "Value",
      "Assigned To",
      "Created",
    ];
    const rows = filteredLeads.map(lead => [
      lead.name,
      lead.email,
      lead.phone,
      lead.company,
      lead.status,
      lead.value,
      lead.assignedTo || "Unassigned",
      new Date(lead.createdAt).toLocaleDateString(),
    ]);

    const csv = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell || ""}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leads-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredLeads.length} leads`);
  };

  const handleBulkSMS = () => {
    if (selectedLeads.size === 0) {
      toast.error("Please select at least one lead");
      return;
    }
    toast.info(`SMS feature coming soon for ${selectedLeads.size} leads`);
  };

  const [showResumeModal, setShowResumeModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [parsedResumeData, setParsedResumeData] = useState<any>(null);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);

  const handleParseResume = () => {
    setShowResumeModal(true);
  };

  const handleResumeParsed = (data: any) => {
    setParsedResumeData(data);
    setShowPreviewModal(true);
  };

  const toggleColumnVisibility = (column: string) => {
    const newColumns = new Set(visibleColumns);
    if (newColumns.has(column)) {
      newColumns.delete(column);
    } else {
      newColumns.add(column);
    }
    setVisibleColumns(newColumns);
  };

  const toggleFilterVisibility = (filter: FilterField) => {
    setVisibleFilters(prev => ({
      ...prev,
      [filter]: !prev[filter],
    }));
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString();
  };

  const formatCurrency = (value: string | number | null) => {
    if (!value) return "-";
    const num = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(num);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Manage Leads</h1>
        </div>

        {/* Filter Section */}
        <Card className="mb-6 border-border">
          <div className="p-4">
            {/* Filter Header */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Filters</h2>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilterFields(!showFilterFields)}
                >
                  <Settings2 className="w-4 h-4 mr-2" />
                  Filter Fields
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  {showFilters ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Filter Fields Manager */}
            {showFilterFields && (
              <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border">
                <p className="text-sm font-medium mb-3 text-foreground">
                  Show/Hide Filter Fields:
                </p>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { key: "name" as FilterField, label: "Name" },
                    { key: "status" as FilterField, label: "Status" },
                    { key: "addedBy" as FilterField, label: "Added By" },
                    { key: "email" as FilterField, label: "Email" },
                    { key: "phone" as FilterField, label: "Phone" },
                  ].map(field => (
                    <label
                      key={field.key}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Checkbox
                        checked={visibleFilters[field.key]}
                        onCheckedChange={() =>
                          toggleFilterVisibility(field.key)
                        }
                      />
                      <span className="text-sm text-muted-foreground">
                        {field.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Filter Inputs */}
            {showFilters && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  {/* Name Filter */}
                  {visibleFilters.name && (
                    <div className="flex flex-col">
                      <label className="text-sm font-medium text-foreground mb-2">
                        Name
                      </label>
                      <Input
                        placeholder="Enter name..."
                        value={filters.name}
                        onChange={e =>
                          setFilters({ ...filters, name: e.target.value })
                        }
                        className="h-9"
                      />
                    </div>
                  )}

                  {/* Status Filter */}
                  {visibleFilters.status && (
                    <div className="flex flex-col">
                      <label className="text-sm font-medium text-foreground mb-2">
                        Status
                      </label>
                      <Select
                        value={filters.status || "all"}
                        onValueChange={value =>
                          setFilters({
                            ...filters,
                            status: value === "all" ? "" : value,
                          })
                        }
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Nothing selected" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="won">Won</SelectItem>
                          <SelectItem value="lost">Lost</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Added By Filter */}
                  {visibleFilters.addedBy && (
                    <div className="flex flex-col">
                      <label className="text-sm font-medium text-foreground mb-2">
                        Added By (Staff)
                      </label>
                      <Select
                        value={filters.addedBy || "all"}
                        onValueChange={value =>
                          setFilters({
                            ...filters,
                            addedBy: value === "all" ? "" : value,
                          })
                        }
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Nothing selected" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Staff</SelectItem>
                          <SelectItem value="prabhat">Prabhat</SelectItem>
                          <SelectItem value="aditya">Aditya</SelectItem>
                          <SelectItem value="john">John</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Email Filter */}
                  {visibleFilters.email && (
                    <div className="flex flex-col">
                      <label className="text-sm font-medium text-foreground mb-2">
                        Email
                      </label>
                      <Input
                        placeholder="Enter email..."
                        value={filters.email}
                        onChange={e =>
                          setFilters({ ...filters, email: e.target.value })
                        }
                        className="h-9"
                      />
                    </div>
                  )}

                  {/* Phone Filter */}
                  {visibleFilters.phone && (
                    <div className="flex flex-col">
                      <label className="text-sm font-medium text-foreground mb-2">
                        Phone Number
                      </label>
                      <Input
                        placeholder="Enter phone..."
                        value={filters.phone}
                        onChange={e =>
                          setFilters({ ...filters, phone: e.target.value })
                        }
                        className="h-9"
                      />
                    </div>
                  )}
                </div>

                {/* Filter Action Buttons */}
                <div className="flex flex-wrap justify-end gap-2 pt-4 border-t border-border">
                  <Button
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    size="sm"
                    onClick={handleSearch}
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    Reset
                  </Button>
                  <Button
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    size="sm"
                  >
                    Save
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Toolbar */}
        <Card className="mb-6 p-4 border-border">
          <div className="space-y-3">
            {/* First Row - Action Buttons */}
            <div className="flex flex-wrap gap-2 items-center">
              <Button
                className="bg-black hover:bg-gray-800 text-white"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Lead
              </Button>

              <Button variant="outline" size="sm">
                <Settings2 className="w-4 h-4 mr-2" />
                Columns
              </Button>

              <Button variant="outline" size="sm">
                Adjust Columns Width
              </Button>

              <Button variant="outline" size="sm">
                Columns Order
              </Button>

              <div className="flex items-center gap-2">
                <Select defaultValue="25">
                  <SelectTrigger className="w-[70px] h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button variant="outline" size="sm" onClick={handleExport}>
                Export
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkSMS}
                disabled={selectedLeads.size === 0}
              >
                Bulk SMS
              </Button>

              <Button variant="outline" size="sm" onClick={handleParseResume}>
                <Upload className="w-4 h-4 mr-2" />
                Parse Resume
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowBulkUploadModal(true)}
              >
                <Upload className="w-4 h-4 mr-2" />
                Bulk Upload
              </Button>

              <ResumeParseModal
                isOpen={showResumeModal}
                onClose={() => setShowResumeModal(false)}
                onParsed={handleResumeParsed}
              />

              {parsedResumeData && (
                <ResumePreviewModal
                  isOpen={showPreviewModal}
                  onClose={() => {
                    setShowPreviewModal(false);
                    setParsedResumeData(null);
                  }}
                  parsedData={parsedResumeData.parsedData}
                  rawData={parsedResumeData.rawData}
                  resumeUrl={parsedResumeData.resumeUrl}
                  resumeKey={parsedResumeData.resumeKey}
                />
              )}

              <BulkResumeUploadModal
                isOpen={showBulkUploadModal}
                onClose={() => setShowBulkUploadModal(false)}
                onSuccess={() => {
                  setShowBulkUploadModal(false);
                  toast.success(
                    "Bulk upload completed. Leads created successfully."
                  );
                }}
              />

              <div className="flex-1 min-w-[200px]">
                <Input placeholder="Search..." className="h-9" />
              </div>
            </div>
          </div>
        </Card>

        {/* Category Tabs */}
        <div className="mb-6">
          <div className="flex gap-4 border-b border-border pb-0">
            {CATEGORIES.map(category => (
              <button
                key={category.id}
                onClick={() => {
                  setSelectedCategory(category.name);
                  setCurrentPage(1);
                }}
                className={`pb-3 px-2 font-medium text-sm transition-colors ${
                  selectedCategory === category.name
                    ? `border-b-2 border-blue-600 text-foreground`
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="flex flex-col items-center">
                  <span>{category.name}</span>
                  <span className={`text-lg font-bold ${category.color}`}>
                    {getLeadsCountByCategory(category.name)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <Card className="border-border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="border-border">
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        selectedLeads.size > 0 &&
                        selectedLeads.size === paginatedLeads.length
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="text-foreground font-semibold">
                    Name
                  </TableHead>
                  {visibleColumns.has("company") && (
                    <TableHead className="text-foreground font-semibold">
                      Company
                    </TableHead>
                  )}
                  {visibleColumns.has("phone") && (
                    <TableHead className="text-foreground font-semibold">
                      Phone
                    </TableHead>
                  )}
                  {visibleColumns.has("assigned") && (
                    <TableHead className="text-foreground font-semibold">
                      Assigned
                    </TableHead>
                  )}
                  {visibleColumns.has("status") && (
                    <TableHead className="text-foreground font-semibold">
                      Status
                    </TableHead>
                  )}
                  {visibleColumns.has("value") && (
                    <TableHead className="text-foreground font-semibold">
                      Value
                    </TableHead>
                  )}
                  {visibleColumns.has("lastContact") && (
                    <TableHead className="text-foreground font-semibold">
                      Last Contact
                    </TableHead>
                  )}
                  {visibleColumns.has("created") && (
                    <TableHead className="text-foreground font-semibold">
                      Created
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <div className="text-muted-foreground">
                        Loading leads...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : paginatedLeads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <div className="text-muted-foreground">
                        No leads found
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedLeads.map(lead => (
                    <TableRow
                      key={lead.id}
                      className="border-border hover:bg-muted/30"
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedLeads.has(lead.id)}
                          onCheckedChange={checked =>
                            handleSelectLead(lead.id, checked as boolean)
                          }
                        />
                      </TableCell>
                      <TableCell
                        className="font-medium text-foreground cursor-pointer hover:text-teal-600 hover:underline"
                        onClick={() => {
                          console.log("[AdminLeads] Clicked lead:", lead);
                          setSelectedLead(lead);
                          setShowDetailModal(true);
                        }}
                      >
                        {lead.name || "(No name)"}
                      </TableCell>
                      {visibleColumns.has("company") && (
                        <TableCell className="text-muted-foreground">
                          {lead.company || "-"}
                        </TableCell>
                      )}
                      {visibleColumns.has("phone") && (
                        <TableCell className="text-muted-foreground">
                          {lead.phone || "-"}
                        </TableCell>
                      )}
                      {visibleColumns.has("assigned") && (
                        <TableCell className="text-muted-foreground">
                          {typeof lead.assignedTo === "object"
                            ? lead.assignedTo?.name
                            : lead.assignedTo || "Unassigned"}
                        </TableCell>
                      )}
                      {visibleColumns.has("status") && (
                        <TableCell>
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                              lead.status === "open"
                                ? "bg-green-100 text-green-700"
                                : lead.status === "won"
                                  ? "bg-blue-100 text-blue-700"
                                  : lead.status === "lost"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {lead.status
                              ? lead.status.charAt(0).toUpperCase() +
                                lead.status.slice(1)
                              : "Pending"}
                          </span>
                        </TableCell>
                      )}
                      {visibleColumns.has("value") && (
                        <TableCell className="text-muted-foreground">
                          {formatCurrency(lead.value)}
                        </TableCell>
                      )}
                      {visibleColumns.has("lastContact") && (
                        <TableCell className="text-muted-foreground">
                          {formatDate(lead.lastContact)}
                        </TableCell>
                      )}
                      {visibleColumns.has("created") && (
                        <TableCell className="text-muted-foreground">
                          {formatDate(lead.createdAt)}
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {filteredLeads.length > ITEMS_PER_PAGE && (
            <div className="flex items-center justify-between p-4 border-t border-border">
              <div className="text-sm text-muted-foreground">
                Showing {startIdx + 1} to{" "}
                {Math.min(startIdx + ITEMS_PER_PAGE, filteredLeads.length)} of{" "}
                {filteredLeads.length} leads
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    page => (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                        className={
                          currentPage === page
                            ? "bg-green-600 hover:bg-green-700 text-white"
                            : ""
                        }
                      >
                        {page}
                      </Button>
                    )
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Lead Detail Modal */}
      {selectedLead && (
        <LeadDetailModal
          leadId={selectedLead.id}
          lead={selectedLead}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedLead(null);
          }}
          onEdit={() => {
            setShowDetailModal(false);
            setShowEditModal(true);
          }}
        />
      )}

      {/* Lead Edit Modal */}
      <LeadEditModal
        isOpen={showEditModal}
        lead={selectedLead}
        onClose={() => {
          setShowEditModal(false);
          setSelectedLead(null);
        }}
        onSave={updatedLead => {
          console.log("Lead updated:", updatedLead);
          setShowEditModal(false);
          setSelectedLead(null);
          toast.success("Lead updated successfully!");
        }}
      />
    </div>
  );
}
