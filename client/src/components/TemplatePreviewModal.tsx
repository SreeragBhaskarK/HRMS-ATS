import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle2 } from "lucide-react";

interface TemplatePreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: {
    id: number;
    name: string;
    description?: string;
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
  };
  isLoading?: boolean;
  onApply: () => void;
}

export function TemplatePreviewModal({
  open,
  onOpenChange,
  template,
  isLoading = false,
  onApply,
}: TemplatePreviewModalProps) {
  if (!template) return null;

  const { data } = template;

  // Group statuses by category
  const statusesByCategory = data.categories.map(category => ({
    category: category.name,
    statuses: data.statuses.filter(s => s.categoryName === category.name),
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preview Template: {template.name}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-6">
            {/* Template Info */}
            <div className="space-y-2">
              <h3 className="font-semibold text-lg">{template.name}</h3>
              {template.description && (
                <p className="text-sm text-muted-foreground">
                  {template.description}
                </p>
              )}
            </div>

            {/* Categories & Statuses */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm">Categories & Statuses</h4>
              <div className="space-y-4">
                {statusesByCategory.map(group => (
                  <div
                    key={group.category}
                    className="border rounded-lg p-4 space-y-3"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      <h5 className="font-medium">{group.category}</h5>
                      <Badge variant="secondary" className="ml-auto">
                        {group.statuses.length} statuses
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-2 ml-6">
                      {group.statuses.map(status => (
                        <div
                          key={status.name}
                          className="flex items-center gap-2 px-3 py-1 rounded-full border text-sm"
                          style={{ borderColor: status.color }}
                        >
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: status.color }}
                          />
                          {status.name}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Backout Reasons */}
            {data.backoutReasons.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-sm">Backout Reasons</h4>
                <div className="border rounded-lg p-4 space-y-2">
                  {data.backoutReasons.map(reason => (
                    <div
                      key={reason.name}
                      className="flex items-center gap-2 text-sm"
                    >
                      <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                      <span>{reason.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary */}
            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 space-y-2">
              <p className="text-sm font-medium">Summary</p>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>
                  • <strong>{data.categories.length}</strong> categories will be
                  created
                </li>
                <li>
                  • <strong>{data.statuses.length}</strong> statuses will be
                  created
                </li>
                <li>
                  • <strong>{data.backoutReasons.length}</strong> backout
                  reasons will be created
                </li>
              </ul>
            </div>

            {/* Warning */}
            <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <p className="text-sm text-amber-900 dark:text-amber-100">
                <strong>⚠️ Note:</strong> Applying this template will replace
                your current workflow configuration. Make sure you have backed
                up any important data.
              </p>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button onClick={onApply} disabled={isLoading}>
            {isLoading ? "Applying..." : "Apply Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
