"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, Edit2, MoreVertical } from "lucide-react";
import { trpc } from "@/lib/trpc";

interface Lead {
  id: number;
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  position?: string;
  status?: string;
  source?: string;
  assignedToId?: number;
  assignedTo?: { id: number; name: string; email: string };
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  leadValue?: number;
  website?: string;
  tags?: string[];
  defaultLanguage?: string;
  bsYear?: string;
  msYear?: string;
  visaStatus?: string;
  yearOfExperience?: string;
  technology?: string;
  teamLead?: string;
  dayMarketing?: string;
  trainer?: string;
  onboardingMonth?: string;
  testingHappyFlow?: string;
  minCommittedIncome?: string;
  openToRelocate?: string;
  categoryId?: number;
  statusId?: number;
  backoutReasonId?: number;
  [key: string]: any;
}

interface LeadEditModalProps {
  isOpen: boolean;
  lead: Lead | null;
  onClose: () => void;
  onSave: (updatedLead: Lead) => void;
}

const STATUSES = ["Pending", "Open", "Won", "Lost", "Interview scheduled"];
const SOURCES = ["Google", "LinkedIn", "Referral", "Event", "Website", "Email"];
const COUNTRIES = ["India", "USA", "UK", "Canada", "Australia"];
const LANGUAGES = ["System Default", "English", "Hindi", "Spanish", "French"];
const STAFF_MEMBERS = [
  { id: 1, name: "Prabhat Mishra" },
  { id: 2, name: "Aditya Kumar" },
  { id: 3, name: "John Smith" },
];

const TABS = [
  { id: "profile", label: "👤 Profile" },
  { id: "contract", label: "📄 Contract" },
  { id: "proposals", label: "📋 Proposals", badge: 1 },
  { id: "tasks", label: "✓ Tasks" },
  { id: "attachments", label: "📎 Attachments", badge: 1 },
  { id: "reminders", label: "🔔 Reminders" },
  { id: "notes", label: "📝 Notes", badge: 1 },
];

export default function LeadEditModal({
  isOpen,
  lead,
  onClose,
  onSave,
}: LeadEditModalProps) {
  const [formData, setFormData] = useState<Lead>(lead || {});
  const [tags, setTags] = useState<string[]>(lead?.tags || []);
  const [tagInput, setTagInput] = useState("");
  const [activeTab, setActiveTab] = useState("profile");

  // Fetch workflow data
  const { data: categories = [] } = trpc.workflow.getCategories.useQuery();
  const { data: statuses = [] } = trpc.workflow.getStatuses.useQuery();
  const { data: backoutReasons = [] } =
    trpc.workflow.getBackoutReasons.useQuery();

  // Get statuses for selected category
  const selectedCategoryStatuses = formData.categoryId
    ? statuses.filter((s: any) => s.categoryId === formData.categoryId)
    : [];

  if (!lead) return null;

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSave = () => {
    onSave({
      ...formData,
      tags,
      categoryId: formData.categoryId || 1, // Default to Pipeline
    });
  };

  const renderProfileTab = () => (
    <div className="space-y-6">
      {/* Category, Status, Backout Reason Row */}
      <div className="grid grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <span className="text-red-500">*</span> Category
          </label>
          <Select
            value={formData.categoryId?.toString() || "1"}
            onValueChange={value => {
              handleInputChange("categoryId", parseInt(value));
              handleInputChange("statusId", undefined); // Reset status when category changes
              handleInputChange("backoutReasonId", undefined);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat: any) => (
                <SelectItem key={cat.id} value={cat.id.toString()}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <span className="text-red-500">*</span> Status
          </label>
          <Select
            value={formData.statusId?.toString() || ""}
            onValueChange={value =>
              handleInputChange("statusId", parseInt(value))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              {selectedCategoryStatuses.map((status: any) => (
                <SelectItem key={status.id} value={status.id.toString()}>
                  {status.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {formData.categoryId === 3 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Backout Reason
            </label>
            <Select
              value={formData.backoutReasonId?.toString() || ""}
              onValueChange={value =>
                handleInputChange("backoutReasonId", parseInt(value))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reason" />
              </SelectTrigger>
              <SelectContent>
                {backoutReasons.map((reason: any) => (
                  <SelectItem key={reason.id} value={reason.id.toString()}>
                    {reason.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Source, Assigned Row */}
      <div className="grid grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <span className="text-red-500">*</span> Source
          </label>
          <Select
            value={formData.source || ""}
            onValueChange={value => handleInputChange("source", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select source" />
            </SelectTrigger>
            <SelectContent>
              {SOURCES.map(source => (
                <SelectItem key={source} value={source}>
                  {source}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Assigned Row */}
      <div className="grid grid-cols-1 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Assigned
          </label>
          <Select
            value={formData.assignedToId?.toString() || ""}
            onValueChange={value =>
              handleInputChange("assignedToId", parseInt(value))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select staff" />
            </SelectTrigger>
            <SelectContent>
              {STAFF_MEMBERS.map(member => (
                <SelectItem key={member.id} value={member.id.toString()}>
                  {member.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tags */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          🏷️ Tags
        </label>
        <div className="flex flex-wrap gap-2 mb-3">
          {tags.map(tag => (
            <div
              key={tag}
              className="bg-gray-200 text-gray-800 px-3 py-1 rounded-full flex items-center gap-2 text-sm"
            >
              {tag}
              <button
                onClick={() => handleRemoveTag(tag)}
                className="text-gray-600 hover:text-gray-800"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Add tag..."
            value={tagInput}
            onChange={e => setTagInput(e.target.value)}
            onKeyPress={e => e.key === "Enter" && handleAddTag()}
          />
          <Button onClick={handleAddTag} variant="outline">
            Add
          </Button>
        </div>
      </div>

      {/* Three Column Layout */}
      <div className="grid grid-cols-3 gap-6">
        {/* Left Column - Lead Information */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900 mb-4">Lead Information</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <span className="text-red-500">*</span> Name
            </label>
            <Input
              value={formData.name || ""}
              onChange={e => handleInputChange("name", e.target.value)}
              placeholder="Lead name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Position
            </label>
            <Input
              value={formData.position || ""}
              onChange={e => handleInputChange("position", e.target.value)}
              placeholder="Position"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <Input
              type="email"
              value={formData.email || ""}
              onChange={e => handleInputChange("email", e.target.value)}
              placeholder="email@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Website
            </label>
            <div className="flex gap-2">
              <Input
                value={formData.website || ""}
                onChange={e => handleInputChange("website", e.target.value)}
                placeholder="website.com"
              />
              <Button variant="outline" size="sm">
                🌐
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone
            </label>
            <Input
              value={formData.phone || ""}
              onChange={e => handleInputChange("phone", e.target.value)}
              placeholder="+1 (555) 000-0000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Lead value
            </label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={formData.leadValue || ""}
                onChange={e =>
                  handleInputChange("leadValue", parseFloat(e.target.value))
                }
                placeholder="0.00"
              />
              <Button variant="outline" size="sm" className="px-3">
                $
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Company
            </label>
            <Input
              value={formData.company || ""}
              onChange={e => handleInputChange("company", e.target.value)}
              placeholder="Company name"
            />
          </div>
        </div>

        {/* Middle Column - General Information */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900 mb-4">
            General Information
          </h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Address
            </label>
            <Input
              value={formData.address || ""}
              onChange={e => handleInputChange("address", e.target.value)}
              placeholder="Street address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              City
            </label>
            <Input
              value={formData.city || ""}
              onChange={e => handleInputChange("city", e.target.value)}
              placeholder="City"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              State
            </label>
            <Input
              value={formData.state || ""}
              onChange={e => handleInputChange("state", e.target.value)}
              placeholder="State"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Country
            </label>
            <Select
              value={formData.country || ""}
              onValueChange={value => handleInputChange("country", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map(country => (
                  <SelectItem key={country} value={country}>
                    {country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Zip Code
            </label>
            <Input
              value={formData.zipCode || ""}
              onChange={e => handleInputChange("zipCode", e.target.value)}
              placeholder="Zip code"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Default Language
            </label>
            <Select
              value={formData.defaultLanguage || ""}
              onValueChange={value =>
                handleInputChange("defaultLanguage", value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map(lang => (
                  <SelectItem key={lang} value={lang}>
                    {lang}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Right Column - Custom Fields */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900 mb-4">Custom Fields</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              BS Year
            </label>
            <Input
              value={formData.bsYear || ""}
              onChange={e => handleInputChange("bsYear", e.target.value)}
              placeholder="BS Year"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              MS Year
            </label>
            <Input
              value={formData.msYear || ""}
              onChange={e => handleInputChange("msYear", e.target.value)}
              placeholder="MS Year"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Visa Status
            </label>
            <Input
              value={formData.visaStatus || ""}
              onChange={e => handleInputChange("visaStatus", e.target.value)}
              placeholder="Visa Status"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Year of Experience
            </label>
            <Input
              value={formData.yearOfExperience || ""}
              onChange={e =>
                handleInputChange("yearOfExperience", e.target.value)
              }
              placeholder="Year of Experience"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Technology
            </label>
            <Input
              value={formData.technology || ""}
              onChange={e => handleInputChange("technology", e.target.value)}
              placeholder="Technology"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Team Lead
            </label>
            <Input
              value={formData.teamLead || ""}
              onChange={e => handleInputChange("teamLead", e.target.value)}
              placeholder="Team Lead"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Day Marketing
            </label>
            <Input
              value={formData.dayMarketing || ""}
              onChange={e => handleInputChange("dayMarketing", e.target.value)}
              placeholder="Day Marketing"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Trainer
            </label>
            <Input
              value={formData.trainer || ""}
              onChange={e => handleInputChange("trainer", e.target.value)}
              placeholder="Trainer"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Onboarding Month
            </label>
            <Input
              value={formData.onboardingMonth || ""}
              onChange={e =>
                handleInputChange("onboardingMonth", e.target.value)
              }
              placeholder="Onboarding Month"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Testing Happy Flow
            </label>
            <Input
              value={formData.testingHappyFlow || ""}
              onChange={e =>
                handleInputChange("testingHappyFlow", e.target.value)
              }
              placeholder="Testing Happy Flow"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Min Committed Income
            </label>
            <Input
              value={formData.minCommittedIncome || ""}
              onChange={e =>
                handleInputChange("minCommittedIncome", e.target.value)
              }
              placeholder="Min Committed Income"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Open to Relocate
            </label>
            <Input
              value={formData.openToRelocate || ""}
              onChange={e =>
                handleInputChange("openToRelocate", e.target.value)
              }
              placeholder="Open to Relocate"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case "profile":
        return renderProfileTab();
      case "contract":
        return (
          <div className="py-8 text-center text-gray-500">
            No contracts available
          </div>
        );
      case "proposals":
        return (
          <div className="py-8 text-center text-gray-500">
            1 proposal available
          </div>
        );
      case "tasks":
        return (
          <div className="py-8 text-center text-gray-500">
            No tasks available
          </div>
        );
      case "attachments":
        return (
          <div className="py-8 text-center text-gray-500">
            1 attachment available
          </div>
        );
      case "reminders":
        return (
          <div className="py-8 text-center text-gray-500">
            No reminders available
          </div>
        );
      case "notes":
        return (
          <div className="py-8 text-center text-gray-500">1 note available</div>
        );
      default:
        return renderProfileTab();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-7xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0"
        showCloseButton={false}
      >
        {/* Green Header */}
        <div className="bg-gradient-to-r from-teal-500 to-green-500 text-white px-6 py-4 flex items-center justify-between flex-shrink-0 rounded-t-lg">
          <h2 className="text-xl font-semibold">
            #{lead.id} - {lead.name}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white/20"
            >
              🖨️ Print
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-white/20"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-gray-100 border-b border-gray-200 px-6 py-3 flex items-center gap-2 flex-shrink-0 overflow-x-auto">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? "bg-white text-gray-900 border-b-2 border-teal-500"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {tab.label}
              {tab.badge && (
                <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-semibold text-white bg-teal-500 rounded-full">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="bg-white px-6 py-3 flex items-center justify-between border-b border-gray-200 flex-shrink-0">
          <div></div>
          <div className="flex items-center gap-2">
            <Button
              onClick={handleSave}
              className="bg-gray-900 hover:bg-gray-800 text-white"
            >
              Save
            </Button>
            <Button
              variant="outline"
              className="border-teal-500 text-teal-500 hover:bg-teal-50"
            >
              <Edit2 className="w-4 h-4 mr-2" />
              Edit
            </Button>
            <Button variant="ghost" size="sm">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-auto p-6 bg-white">
          {renderTabContent()}
        </div>

        {/* Close Button in Footer */}
        <div className="bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-end flex-shrink-0 rounded-b-lg">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
