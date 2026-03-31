import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { Plus, Search, FileUp, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { BulkResumeParser } from "@/components/BulkResumeParser";

const statusColors: Record<string, string> = {
  new: "bg-green-100 text-green-800",
  screening: "bg-yellow-100 text-yellow-800",
  interview: "bg-purple-100 text-purple-800",
  offer: "bg-green-100 text-green-800",
  onboarded: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  hired: "bg-green-100 text-green-800",
};

export default function AdminAtsCandidates() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | undefined>();
  const [showResumeParser, setShowResumeParser] = useState(false);

  const {
    data: candidates,
    isLoading,
    refetch,
  } = trpc.ats.listCandidates.useQuery({
    search: search || undefined,
    status: status as any,
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">ATS - Candidates</h1>
          <p className="text-gray-600 mt-1">
            Manage and track candidates from resume uploads
          </p>
        </div>
        <Dialog open={showResumeParser} onOpenChange={setShowResumeParser}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <FileUp size={18} />
              Upload Resumes
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Bulk Resume Parser</DialogTitle>
            </DialogHeader>
            <BulkResumeParser />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
            <Input
              placeholder="Search candidates by name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <select
          value={status || ""}
          onChange={e => setStatus(e.target.value || undefined)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="">All Status</option>
          <option value="new">New</option>
          <option value="screening">Screening</option>
          <option value="interview">Interview</option>
          <option value="offer">Offer</option>
          <option value="onboarded">Onboarded</option>
          <option value="rejected">Rejected</option>
          <option value="hired">Hired</option>
        </select>
      </div>

      {/* Candidates List */}
      <div className="grid gap-4">
        {isLoading ? (
          <div className="text-center py-8">Loading candidates...</div>
        ) : candidates && candidates.length > 0 ? (
          candidates.map((candidate: any) => (
            <Card
              key={candidate.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">
                      {candidate.fullName}
                    </h3>
                    <div className="flex gap-4 mt-2 text-sm text-gray-600">
                      {candidate.email && <span>{candidate.email}</span>}
                      {candidate.phone && <span>{candidate.phone}</span>}
                      {candidate.currentCompany && (
                        <span>{candidate.currentCompany}</span>
                      )}
                    </div>
                    {candidate.currentTitle && (
                      <p className="text-sm text-gray-500 mt-1">
                        {candidate.currentTitle}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge className={statusColors[candidate.status]}>
                      {candidate.status}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate(`/admin/ats/candidates/${candidate.id}`)
                      }
                      className="gap-2"
                    >
                      <Eye size={16} />
                      View
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">No candidates found</p>
                <Dialog
                  open={showResumeParser}
                  onOpenChange={setShowResumeParser}
                >
                  <DialogTrigger asChild>
                    <Button className="gap-2">
                      <FileUp size={18} />
                      Upload Your First Resume
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Bulk Resume Parser</DialogTitle>
                    </DialogHeader>
                    <BulkResumeParser />
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
