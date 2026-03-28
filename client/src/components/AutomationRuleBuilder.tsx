import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Zap, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Rule {
  id: number;
  name: string;
  triggerType: "lead_created" | "lead_status_changed" | "time_based" | "manual";
  action: "auto_assign" | "escalate" | "notify" | "update_status";
  enabled: boolean;
}

interface AutomationRuleBuilderProps {
  rules?: Rule[];
  onRuleCreate?: (rule: any) => void;
  onRuleUpdate?: (id: number, rule: any) => void;
  onRuleDelete?: (id: number) => void;
}

const TRIGGER_TYPES = [
  { value: "lead_created", label: "When Lead is Created" },
  { value: "lead_status_changed", label: "When Lead Status Changes" },
  { value: "time_based", label: "After Time Period" },
  { value: "manual", label: "Manual Trigger" },
];

const ACTIONS = [
  { value: "auto_assign", label: "Auto-Assign to Team Member" },
  { value: "escalate", label: "Escalate to Manager" },
  { value: "notify", label: "Send Notification" },
  { value: "update_status", label: "Update Lead Status" },
];

export function AutomationRuleBuilder({
  rules = [],
  onRuleCreate,
  onRuleUpdate,
  onRuleDelete,
}: AutomationRuleBuilderProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newRule, setNewRule] = useState({
    name: "",
    triggerType: "lead_created",
    action: "auto_assign",
  });

  const handleCreateRule = () => {
    if (!newRule.name.trim()) {
      toast.error("Please enter a rule name");
      return;
    }

    onRuleCreate?.({
      ...newRule,
      enabled: true,
    });

    setNewRule({
      name: "",
      triggerType: "lead_created",
      action: "auto_assign",
    });
    setIsCreating(false);
    toast.success("Automation rule created");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Automation Rules
          </CardTitle>
          <CardDescription>
            Create rules to automatically manage leads and team assignments
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Existing Rules */}
          {rules.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold text-sm">Active Rules</h3>
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
                >
                  <div className="flex-1">
                    <p className="font-medium text-sm">{rule.name}</p>
                    <p className="text-xs text-gray-600">
                      {TRIGGER_TYPES.find((t) => t.value === rule.triggerType)
                        ?.label ||
                        rule.triggerType}{" "}
                      →{" "}
                      {ACTIONS.find((a) => a.value === rule.action)?.label ||
                        rule.action}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        rule.enabled ? "bg-green-500" : "bg-gray-300"
                      }`}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onRuleDelete?.(rule.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Create New Rule */}
          {!isCreating ? (
            <Button
              onClick={() => setIsCreating(true)}
              variant="outline"
              className="w-full gap-2"
            >
              <Plus className="h-4 w-4" />
              Create New Rule
            </Button>
          ) : (
            <div className="space-y-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div>
                <label className="text-sm font-medium mb-1 block">
                  Rule Name
                </label>
                <Input
                  placeholder="e.g., Auto-assign high-value leads"
                  value={newRule.name}
                  onChange={(e) =>
                    setNewRule({ ...newRule, name: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">
                  Trigger
                </label>
                <select
                  value={newRule.triggerType}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      triggerType: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 border rounded-md text-sm"
                >
                  {TRIGGER_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">
                  Action
                </label>
                <select
                  value={newRule.action}
                  onChange={(e) =>
                    setNewRule({ ...newRule, action: e.target.value as any })
                  }
                  className="w-full px-3 py-2 border rounded-md text-sm"
                >
                  {ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleCreateRule}
                  size="sm"
                  className="flex-1"
                >
                  Create Rule
                </Button>
                <Button
                  onClick={() => setIsCreating(false)}
                  size="sm"
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          <p className="text-xs text-gray-600 pt-2">
            💡 Tip: Combine multiple rules to create complex automation workflows
            for your team
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
