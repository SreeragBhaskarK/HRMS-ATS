import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Layers, TrendingUp, Users, Headset } from "lucide-react";

interface TemplateCardProps {
  template: {
    id: number;
    name: string;
    description: string | null;
    icon: string;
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
  onApply: (templateId: number) => void;
  onEdit?: (template: any) => void;
  onDelete?: (templateId: number) => void;
  isLoading?: boolean;
  isPreset?: boolean;
}

const iconMap: Record<string, React.ReactNode> = {
  "trending-up": <TrendingUp className="w-8 h-8" />,
  users: <Users className="w-8 h-8" />,
  headset: <Headset className="w-8 h-8" />,
  layers: <Layers className="w-8 h-8" />,
};

export function TemplateCard({
  template,
  onApply,
  onEdit,
  onDelete,
  isLoading,
  isPreset,
}: TemplateCardProps) {
  const icon = iconMap[template.icon] || <Layers className="w-8 h-8" />;
  const categoryCount = template.data?.categories?.length || 0;
  const statusCount = template.data?.statuses?.length || 0;
  const reasonCount = template.data?.backoutReasons?.length || 0;

  return (
    <Card className="flex flex-col h-full overflow-hidden hover:shadow-lg transition-shadow">
      {/* Header with icon and title */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 border-b">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 flex-1">
            <div className="text-blue-600">{icon}</div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-gray-900">
                {template.name}
              </h3>
              <p className="text-sm text-gray-600 line-clamp-2">
                {template.description}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-4">
        {/* Statistics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center p-2 bg-gray-50 rounded">
            <div className="text-xl font-bold text-gray-900">
              {categoryCount}
            </div>
            <div className="text-xs text-gray-600">Categories</div>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <div className="text-xl font-bold text-gray-900">{statusCount}</div>
            <div className="text-xs text-gray-600">Statuses</div>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <div className="text-xl font-bold text-gray-900">{reasonCount}</div>
            <div className="text-xs text-gray-600">Reasons</div>
          </div>
        </div>

        {/* Categories preview */}
        <div>
          <p className="text-xs font-semibold text-gray-700 mb-2">
            Categories:
          </p>
          <div className="flex flex-wrap gap-2">
            {template.data.categories.map(cat => (
              <Badge key={cat.name} variant="secondary" className="text-xs">
                {cat.name}
              </Badge>
            ))}
          </div>
        </div>

        {/* Statuses preview (first 3) */}
        <div>
          <p className="text-xs font-semibold text-gray-700 mb-2">
            Sample Statuses:
          </p>
          <div className="flex flex-wrap gap-2">
            {template.data.statuses.slice(0, 3).map(status => (
              <div
                key={`${status.categoryName}-${status.name}`}
                className="flex items-center gap-1 text-xs px-2 py-1 bg-gray-50 rounded"
              >
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: status.color }}
                />
                <span>{status.name}</span>
              </div>
            ))}
            {statusCount > 3 && (
              <span className="text-xs text-gray-500 px-2 py-1">
                +{statusCount - 3} more
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer with buttons */}
      <div className="p-4 border-t bg-gray-50 space-y-2">
        <Button
          onClick={() => onApply(template.id)}
          disabled={isLoading}
          className="w-full"
          size="sm"
        >
          {isLoading ? "Applying..." : "Apply Template"}
        </Button>
        {!isPreset && (
          <div className="flex gap-2">
            {onEdit && (
              <Button
                onClick={() => onEdit(template)}
                variant="outline"
                size="sm"
                className="flex-1"
              >
                Edit
              </Button>
            )}
            {onDelete && (
              <Button
                onClick={() => onDelete(template.id)}
                variant="destructive"
                size="sm"
                className="flex-1"
              >
                Delete
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
