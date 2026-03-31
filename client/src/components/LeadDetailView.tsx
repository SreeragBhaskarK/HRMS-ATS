"use client";

import React, { useState } from "react";
import { X, Printer, ChevronLeft, ChevronRight, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface Lead {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  position?: string;
  status?: string;
  source?: string;
  value?: string | number;
  assignedTo?: any;
  createdAt?: Date;
  lastContact?: Date;
  [key: string]: any;
}

interface LeadDetailViewProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: () => void;
}

const TABS = [
  { id: "profile", label: "Profile", icon: "👤" },
  { id: "contract", label: "Contract", icon: "📄" },
  { id: "proposals", label: "Proposals", icon: "📋", badge: 1 },
  { id: "tasks", label: "Tasks", icon: "✓", badge: 0 },
  { id: "attachments", label: "Attachments", icon: "📎", badge: 1 },
  { id: "reminders", label: "Reminders", icon: "🔔", badge: 0 },
  { id: "notes", label: "Notes", icon: "📝", badge: 0 },
];

export default function LeadDetailView({
  lead,
  isOpen,
  onClose,
  onEdit,
}: LeadDetailViewProps) {
  const [activeTab, setActiveTab] = useState("profile");

  if (!lead || !lead.name) return null;

  const formatCurrency = (value: string | number | null | undefined) => {
    if (!value) return "-";
    const num = typeof value === "string" ? parseFloat(value) : value;
    if (isNaN(num)) return "-";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(num);
  };

  const formatDate = (date: Date | string | undefined) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString();
  };

  const getAssignedToName = () => {
    if (typeof lead.assignedTo === "object") {
      return lead.assignedTo?.name || "Unassigned";
    }
    return lead.assignedTo || "Unassigned";
  };

  const handleTabScroll = (direction: "left" | "right") => {
    const container = document.getElementById("tabs-container-detail");
    if (container) {
      const scrollAmount = 200;
      container.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-7xl h-[90vh] p-0 overflow-hidden bg-background border-border flex flex-col"
        showCloseButton={false}
      >
        {/* Large Fixed Header with Green/Teal Gradient */}
        <div className="bg-gradient-to-r from-teal-500 to-green-500 text-white p-8 flex items-center justify-between flex-shrink-0">
          <div className="flex-1">
            <h2 className="text-4xl font-bold">{lead.name || "Lead"}</h2>
            {lead.id && (
              <p className="text-teal-100 mt-1 text-sm">Lead ID: #{lead.id}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            {onEdit && (
              <Button
                variant="ghost"
                size="lg"
                className="text-white hover:bg-white/20"
                onClick={onEdit}
              >
                <Edit2 className="w-5 h-5 mr-2" />
                Edit
              </Button>
            )}
            <Button
              variant="ghost"
              size="lg"
              className="text-white hover:bg-white/20"
              onClick={() => window.print()}
            >
              <Printer className="w-5 h-5 mr-2" />
              Print
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="text-white hover:bg-white/20"
              onClick={onClose}
            >
              <X className="w-6 h-6" />
            </Button>
          </div>
        </div>

        {/* Tab Navigation - Fixed */}
        <div className="border-b border-border bg-white px-4 py-0 flex items-center gap-0 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleTabScroll("left")}
            className="p-2 h-12 w-12 flex-shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <div
            id="tabs-container-detail"
            className="flex-1 overflow-x-auto scrollbar-hide flex gap-0"
          >
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-4 whitespace-nowrap text-sm font-medium transition-colors flex items-center gap-2 flex-shrink-0 border-b-2 ${
                  activeTab === tab.id
                    ? "border-teal-500 text-teal-600"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.icon} {tab.label}
                {tab.badge ? (
                  <span className="ml-1 bg-teal-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleTabScroll("right")}
            className="p-2 h-12 w-12 flex-shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Content Area - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "profile" && (
            <div className="space-y-6">
              {/* Action Buttons */}
              <div className="flex gap-3 mb-6">
                <Button className="bg-teal-600 hover:bg-teal-700 text-white">
                  Convert to customer
                </Button>
                <Button variant="outline">More</Button>
              </div>

              {/* Three Column Layout */}
              <div className="grid grid-cols-3 gap-8">
                {/* Left Column - Lead Information */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4">
                    Lead Information
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Name
                      </label>
                      <p className="font-medium text-foreground">{lead.name}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Position
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.position || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Email Address
                      </label>
                      <p className="font-medium text-teal-600 cursor-pointer hover:underline">
                        {lead.email || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Website
                      </label>
                      <p className="font-medium text-teal-600 cursor-pointer hover:underline">
                        {lead.website || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Phone
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.phone || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Lead value
                      </label>
                      <p className="font-medium text-foreground">
                        {formatCurrency(lead.value)}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Company
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.company || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Address
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.address || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        City
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.city || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        State
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.state || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Country
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.country || "-"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Middle Column - General Information */}
                <div>
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      General Information
                    </h3>
                    <div className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded text-sm font-medium">
                      General Information
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Status
                      </label>
                      <div className="mt-1">
                        <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-700">
                          {lead.status || "Pending"}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Source
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.source || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Default Language
                      </label>
                      <p className="font-medium text-foreground">
                        System Default
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Assigned
                      </label>
                      <p className="font-medium text-foreground">
                        {getAssignedToName()}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Tags
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.tags || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Created
                      </label>
                      <p className="font-medium text-foreground">
                        {formatDate(lead.createdAt)}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Last Contact
                      </label>
                      <p className="font-medium text-foreground">
                        {formatDate(lead.lastContact)}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Public
                      </label>
                      <p className="font-medium text-foreground">No</p>
                    </div>
                  </div>
                </div>

                {/* Right Column - Custom Fields */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4">
                    Custom Fields
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-muted-foreground">
                        BS Year
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.bsYear || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        MS Year
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.msYear || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Visa Status
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.visaStatus || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Year of Experience
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.yearsOfExperience || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Technology
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.technology || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Team Lead
                      </label>
                      <p className="font-medium text-foreground">
                        {lead.teamLead || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Pratiksha
                      </label>
                      <p className="font-medium text-foreground">
                        Day Marketing
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Trainer
                      </label>
                      <p className="font-medium text-foreground">-</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Onboarding Month
                      </label>
                      <p className="font-medium text-foreground">Feb 26</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Testing Happy flow
                      </label>
                      <p className="font-medium text-foreground">-</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Min Committed Income
                      </label>
                      <p className="font-medium text-foreground">-</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">
                        Open to relocate
                      </label>
                      <p className="font-medium text-foreground">-</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "contract" && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No contracts found</p>
            </div>
          )}

          {activeTab === "proposals" && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">1 proposal available</p>
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No tasks assigned</p>
            </div>
          )}

          {activeTab === "attachments" && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">1 attachment available</p>
            </div>
          )}

          {activeTab === "reminders" && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No reminders set</p>
            </div>
          )}

          {activeTab === "notes" && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No notes yet</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
