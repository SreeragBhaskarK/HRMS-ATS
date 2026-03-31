import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileText, Download } from "lucide-react";
import { toast } from "sonner";

interface TeamMember {
  id: number;
  name: string;
  role: string;
}

interface Lead {
  id: number;
  assignedToId: number;
  status: string;
  value: string;
  createdAt: string;
}

interface PerformanceReportGeneratorProps {
  teamMembers: TeamMember[];
  leads: Lead[];
  teamName?: string;
}

export function PerformanceReportGenerator({
  teamMembers,
  leads,
  teamName = "Team",
}: PerformanceReportGeneratorProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const generateReport = () => {
    if (!selectedMemberId) {
      toast.error("Please select a team member");
      return;
    }

    const member = teamMembers.find(m => m.id === selectedMemberId);
    if (!member) return;

    const memberLeads = leads.filter(l => l.assignedToId === selectedMemberId);
    const filteredLeads = memberLeads.filter(l => {
      const leadDate = new Date(l.createdAt);
      if (startDate && leadDate < new Date(startDate)) return false;
      if (endDate && leadDate > new Date(endDate)) return false;
      return true;
    });

    const conversions = filteredLeads.filter(l => l.status === "won").length;
    const totalValue = filteredLeads.reduce(
      (sum, l) => sum + (parseFloat(l.value) || 0),
      0
    );
    const avgDealSize =
      filteredLeads.length > 0 ? totalValue / filteredLeads.length : 0;
    const conversionRate =
      filteredLeads.length > 0 ? (conversions / filteredLeads.length) * 100 : 0;

    // Calculate team averages for comparison
    const teamConversions = leads.filter(l => l.status === "won").length;
    const teamTotalValue = leads.reduce(
      (sum, l) => sum + (parseFloat(l.value) || 0),
      0
    );
    const teamAvgDealSize =
      leads.length > 0 ? teamTotalValue / leads.length : 0;
    const teamConversionRate =
      leads.length > 0 ? (teamConversions / leads.length) * 100 : 0;

    // Generate HTML report
    const reportHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Performance Report - ${member.name}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
          .header { text-align: center; border-bottom: 3px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; }
          .header h1 { margin: 0; color: #1f2937; }
          .header p { margin: 5px 0; color: #6b7280; }
          .section { margin-bottom: 30px; }
          .section h2 { color: #3b82f6; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
          .metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 15px; }
          .metric-box { background: #f3f4f6; padding: 15px; border-radius: 8px; border-left: 4px solid #3b82f6; }
          .metric-label { font-size: 12px; color: #6b7280; text-transform: uppercase; }
          .metric-value { font-size: 28px; font-weight: bold; color: #1f2937; margin-top: 5px; }
          .comparison { background: #f0fdf4; padding: 15px; border-radius: 8px; margin-top: 15px; }
          .comparison h3 { margin-top: 0; color: #16a34a; }
          .comparison-row { display: flex; justify-content: space-between; margin: 8px 0; }
          .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Performance Report</h1>
          <p>${member.name} • ${member.role}</p>
          <p>${teamName}</p>
          <p>Generated: ${new Date().toLocaleDateString()} • Period: ${startDate || "All time"} to ${endDate || "Today"}</p>
        </div>

        <div class="section">
          <h2>Key Metrics</h2>
          <div class="metrics">
            <div class="metric-box">
              <div class="metric-label">Total Leads</div>
              <div class="metric-value">${filteredLeads.length}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Conversions</div>
              <div class="metric-value">${conversions}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Conversion Rate</div>
              <div class="metric-value">${conversionRate.toFixed(1)}%</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Total Revenue</div>
              <div class="metric-value">$${totalValue.toLocaleString()}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Average Deal Size</div>
              <div class="metric-value">$${avgDealSize.toLocaleString()}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Lost Deals</div>
              <div class="metric-value">${filteredLeads.filter(l => l.status === "lost").length}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <h2>Team Comparison</h2>
          <div class="comparison">
            <h3>How you compare to team average:</h3>
            <div class="comparison-row">
              <span>Conversion Rate:</span>
              <strong>${conversionRate.toFixed(1)}% vs ${teamConversionRate.toFixed(1)}% (Team Avg)</strong>
            </div>
            <div class="comparison-row">
              <span>Average Deal Size:</span>
              <strong>$${avgDealSize.toLocaleString()} vs $${teamAvgDealSize.toLocaleString()} (Team Avg)</strong>
            </div>
            <div class="comparison-row">
              <span>Performance Index:</span>
              <strong>${((conversionRate / (teamConversionRate || 1)) * 100).toFixed(0)}% of team average</strong>
            </div>
          </div>
        </div>

        <div class="footer">
          <p>This is a confidential performance report. For questions, contact your manager.</p>
        </div>
      </body>
      </html>
    `;

    // Create and download PDF
    const element = document.createElement("div");
    element.innerHTML = reportHTML;
    document.body.appendChild(element);

    // Use print to PDF functionality
    const printWindow = window.open("", "", "height=600,width=800");
    if (printWindow) {
      printWindow.document.write(reportHTML);
      printWindow.document.close();
      printWindow.print();
      setTimeout(() => printWindow.close(), 250);
    }

    document.body.removeChild(element);
    toast.success("Report generated successfully");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Generate Performance Report
        </CardTitle>
        <CardDescription>
          Create personalized performance reports for team members
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium mb-2 block">
            Select Team Member
          </label>
          <select
            value={selectedMemberId || ""}
            onChange={e =>
              setSelectedMemberId(
                e.target.value ? parseInt(e.target.value) : null
              )
            }
            className="w-full px-3 py-2 border rounded-md"
          >
            <option value="">Choose a team member...</option>
            {teamMembers.map(member => (
              <option key={member.id} value={member.id}>
                {member.name} ({member.role})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-2 block">
              Start Date (Optional)
            </label>
            <Input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">
              End Date (Optional)
            </label>
            <Input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <Button onClick={generateReport} className="w-full gap-2">
          <Download className="h-4 w-4" />
          Generate & Print Report
        </Button>

        <p className="text-xs text-gray-600">
          Reports include key metrics, conversion rates, deal statistics, and
          team comparison analysis.
        </p>
      </CardContent>
    </Card>
  );
}
