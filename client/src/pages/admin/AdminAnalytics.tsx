import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { usePermission } from "@/_core/hooks/usePermission";
import { trpc } from "@/lib/trpc";
import { ResumeAnalyticsDashboard } from "@/components/ResumeAnalyticsDashboard";
import { CRMLayout } from "@/components/CRMLayout";
import { TeamPerformanceAnalytics } from "@/components/TeamPerformanceAnalytics";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download } from "lucide-react";
import { toast } from "sonner";

export function AdminAnalytics() {
  const { user } = useAuth();
  const { canViewAnalytics } = usePermission();

  const { data: teamMembers = [] } = trpc.teams.getManagerTeam.useQuery(
    { managerId: user?.id || 0 },
    { enabled: !!user?.id && canViewAnalytics() }
  );

  const { data: leads = [] } = trpc.leads.list.useQuery(
    { limit: 1000 },
    { enabled: canViewAnalytics() }
  );

  const handleExportAnalytics = () => {
    try {
      const headers = [
        "Name",
        "Leads",
        "Conversions",
        "Conversion Rate",
        "Total Value",
        "Avg Deal Size",
      ];
      const rows = teamMembers.map(member => {
        const memberLeads = leads.filter(l => l.assignedToId === member.id);
        const conversions = memberLeads.filter(l => l.status === "won").length;
        const totalValue = memberLeads.reduce(
          (sum, l) => sum + (parseFloat(l.value) || 0),
          0
        );
        const conversionRate =
          memberLeads.length > 0 ? (conversions / memberLeads.length) * 100 : 0;
        const avgDealSize =
          memberLeads.length > 0 ? totalValue / memberLeads.length : 0;

        return [
          member.name,
          memberLeads.length,
          conversions,
          conversionRate.toFixed(2),
          totalValue.toFixed(2),
          avgDealSize.toFixed(2),
        ];
      });

      const csvContent = [
        headers.join(","),
        ...rows.map(row => row.join(",")),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `team-analytics-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("Analytics exported successfully");
    } catch (error) {
      toast.error("Failed to export analytics");
    }
  };

  return (
    <CRMLayout>
      <div className="space-y-6 p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
            <p className="text-muted-foreground mt-2">
              Monitor your business metrics and performance
            </p>
          </div>
          <Button
            onClick={handleExportAnalytics}
            variant="outline"
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        <Tabs defaultValue="resume" className="w-full">
          <TabsList>
            <TabsTrigger value="resume">Resume Analytics</TabsTrigger>
            <TabsTrigger value="team">Team Performance</TabsTrigger>
          </TabsList>

          <TabsContent value="resume">
            <ResumeAnalyticsDashboard />
          </TabsContent>

          <TabsContent value="team" className="space-y-6">
            {teamMembers.length > 0 ? (
              <TeamPerformanceAnalytics
                teamMembers={teamMembers}
                leads={leads}
              />
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-gray-500">
                  No team members found. You need to be a manager to view team
                  analytics.
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </CRMLayout>
  );
}
