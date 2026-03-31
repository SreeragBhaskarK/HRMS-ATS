import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, GripVertical, User, DollarSign } from "lucide-react";
import { toast } from "sonner";

interface LeadCard {
  lead: any;
  stage: any;
  assignedTo: any;
}

export default function KanbanBoard() {
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const dragLeadId = useRef<number | null>(null);

  const { data: stages } = trpc.leadStages.list.useQuery();
  const { data: leads, isLoading, refetch } = trpc.leads.list.useQuery({});
  const updateLead = trpc.leads.update.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Lead stage updated");
    },
    onError: () => toast.error("Failed to update lead"),
  });

  const stageList = (stages as any[]) ?? [];
  const leadList = (leads as any[]) ?? [];

  const getLeadsForStage = (stageId: number) =>
    leadList.filter(
      (item: LeadCard) =>
        item.lead.stageId === stageId &&
        item.lead.status !== "won" &&
        item.lead.status !== "lost"
    );

  const handleDragStart = (e: React.DragEvent, leadId: number) => {
    dragLeadId.current = leadId;
    setDragging(leadId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, stageId: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOver(stageId);
  };

  const handleDrop = (e: React.DragEvent, stageId: number) => {
    e.preventDefault();
    if (dragLeadId.current !== null) {
      updateLead.mutate({ id: dragLeadId.current, stageId });
    }
    setDragging(null);
    setDragOver(null);
    dragLeadId.current = null;
  };

  const handleDragEnd = () => {
    setDragging(null);
    setDragOver(null);
    dragLeadId.current = null;
  };

  const priorityColors: Record<string, string> = {
    low: "bg-gray-100 text-gray-600",
    medium: "bg-amber-100 text-amber-700",
    high: "bg-red-100 text-red-700",
    urgent: "bg-purple-100 text-purple-700",
  };

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Lead Pipeline</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Drag and drop leads between stages
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4 min-w-max">
              {stageList.map((stage: any) => {
                const stageLeads = getLeadsForStage(stage.id);
                const totalValue = stageLeads.reduce(
                  (s: number, item: LeadCard) =>
                    s + Number(item.lead.value ?? 0),
                  0
                );
                const isOver = dragOver === stage.id;
                return (
                  <div
                    key={stage.id}
                    className={`w-72 flex flex-col rounded-xl border-2 transition-all ${isOver ? "border-primary bg-primary/5 shadow-lg" : "border-border bg-muted/20"}`}
                    onDragOver={e => handleDragOver(e, stage.id)}
                    onDrop={e => handleDrop(e, stage.id)}
                  >
                    {/* Column Header */}
                    <div className="p-3 border-b border-border">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: stage.color }}
                          />
                          <span className="font-semibold text-sm text-foreground">
                            {stage.name}
                          </span>
                          <span className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full font-medium">
                            {stageLeads.length}
                          </span>
                        </div>
                      </div>
                      {totalValue > 0 && (
                        <div className="flex items-center gap-1 mt-1.5">
                          <DollarSign
                            size={11}
                            className="text-muted-foreground"
                          />
                          <span className="text-xs text-muted-foreground">
                            $
                            {totalValue.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Cards */}
                    <div className="flex-1 p-2 space-y-2 min-h-24">
                      {stageLeads.map((item: LeadCard) => (
                        <div
                          key={item.lead.id}
                          draggable
                          onDragStart={e => handleDragStart(e, item.lead.id)}
                          onDragEnd={handleDragEnd}
                          className={`bg-background border border-border rounded-lg p-3 cursor-grab active:cursor-grabbing shadow-sm hover:shadow-md transition-all select-none ${dragging === item.lead.id ? "opacity-50 scale-95" : ""}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm text-foreground truncate">
                                {item.lead.name}
                              </div>
                              {item.lead.company && (
                                <div className="text-xs text-muted-foreground truncate mt-0.5">
                                  {item.lead.company}
                                </div>
                              )}
                            </div>
                            <GripVertical
                              size={14}
                              className="text-muted-foreground flex-shrink-0 mt-0.5"
                            />
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <span
                              className={`text-xs font-medium px-1.5 py-0.5 rounded ${priorityColors[item.lead.priority]}`}
                            >
                              {item.lead.priority}
                            </span>
                            {item.lead.value && (
                              <span className="text-xs text-muted-foreground font-medium">
                                $
                                {Number(item.lead.value).toLocaleString(
                                  "en-US",
                                  {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  }
                                )}
                              </span>
                            )}
                          </div>
                          {item.assignedTo && (
                            <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-border">
                              <div className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <span className="text-primary text-xs font-semibold">
                                  {item.assignedTo.name
                                    ?.charAt(0)
                                    ?.toUpperCase()}
                                </span>
                              </div>
                              <span className="text-xs text-muted-foreground truncate">
                                {item.assignedTo.name}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                      {stageLeads.length === 0 && (
                        <div
                          className={`h-16 rounded-lg border-2 border-dashed flex items-center justify-center transition-colors ${isOver ? "border-primary/50 bg-primary/5" : "border-border"}`}
                        >
                          <span className="text-xs text-muted-foreground">
                            Drop leads here
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </CRMLayout>
  );
}
