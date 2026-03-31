import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ApplyTemplateModalProps {
  template: {
    id: number;
    name: string;
    description: string | null;
    data: {
      categories: Array<{ name: string; position: number }>;
      statuses: Array<{
        categoryName: string;
        name: string;
        color: string;
        position: number;
      }>;
      backoutReasons: Array<{ name: string; position: number }>;
    };
  } | null;
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  onApply: (clearExisting: boolean) => void;
}

export function ApplyTemplateModal({
  template,
  isOpen,
  isLoading,
  onClose,
  onApply,
}: ApplyTemplateModalProps) {
  const [clearExisting, setClearExisting] = useState(false);

  if (!template) return null;

  const categoryCount = template.data.categories.length;
  const statusCount = template.data.statuses.length;
  const reasonCount = template.data.backoutReasons.length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Apply Template: {template.name}</DialogTitle>
          <DialogDescription>{template.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-4">
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="text-2xl font-bold text-blue-900">
                {categoryCount}
              </div>
              <div className="text-sm text-blue-700">Categories</div>
            </div>
            <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
              <div className="text-2xl font-bold text-purple-900">
                {statusCount}
              </div>
              <div className="text-sm text-purple-700">Statuses</div>
            </div>
            <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
              <div className="text-2xl font-bold text-orange-900">
                {reasonCount}
              </div>
              <div className="text-sm text-orange-700">Backout Reasons</div>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Categories</h4>
            <div className="flex flex-wrap gap-2">
              {template.data.categories.map(cat => (
                <Badge key={cat.name} variant="outline">
                  {cat.name}
                </Badge>
              ))}
            </div>
          </div>

          {/* Statuses grouped by category */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">
              Statuses by Category
            </h4>
            <div className="space-y-3">
              {template.data.categories.map(cat => {
                const categoryStatuses = template.data.statuses.filter(
                  s => s.categoryName === cat.name
                );
                return (
                  <div key={cat.name}>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      {cat.name}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {categoryStatuses.map(status => (
                        <div
                          key={`${cat.name}-${status.name}`}
                          className="flex items-center gap-2 px-3 py-1 bg-gray-50 rounded-full text-sm"
                        >
                          <div
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: status.color }}
                          />
                          <span>{status.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Backout Reasons */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">
              Backout Reasons
            </h4>
            <div className="flex flex-wrap gap-2">
              {template.data.backoutReasons.map(reason => (
                <Badge key={reason.name} variant="secondary">
                  {reason.name}
                </Badge>
              ))}
            </div>
          </div>

          {/* Clear existing option */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="flex items-center space-x-3 mt-2">
                <Checkbox
                  id="clear-existing"
                  checked={clearExisting}
                  onCheckedChange={checked =>
                    setClearExisting(checked as boolean)
                  }
                />
                <Label
                  htmlFor="clear-existing"
                  className="font-normal cursor-pointer"
                >
                  Clear existing workflow (replace all categories, statuses, and
                  reasons)
                </Label>
              </div>
              <p className="text-xs text-gray-600 mt-2 ml-6">
                {clearExisting
                  ? "⚠️ This will delete all existing categories, statuses, and reasons"
                  : "✓ New items will be added to your existing workflow"}
              </p>
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={() => onApply(clearExisting)} disabled={isLoading}>
            {isLoading ? "Applying..." : "Apply Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
