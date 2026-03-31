import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";

interface TeamMember {
  id: number;
  name: string;
  role: string;
  managerId?: number;
}

interface OrgChartExportProps {
  teamMembers: TeamMember[];
  teamName?: string;
}

export function OrgChartExport({
  teamMembers,
  teamName = "Organization",
}: OrgChartExportProps) {
  const generateSVGOrgChart = (): string => {
    const managers = teamMembers.filter(m => m.role === "manager");
    const teamLeads = teamMembers.filter(m => m.role === "team_lead");
    const agents = teamMembers.filter(m => m.role === "agent");

    const boxWidth = 200;
    const boxHeight = 80;
    const verticalGap = 120;
    const horizontalGap = 30;

    let svg = `
      <svg width="1200" height="800" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <style>
            .manager-box { fill: #3b82f6; }
            .lead-box { fill: #8b5cf6; }
            .agent-box { fill: #10b981; }
            .text { fill: white; font-family: Arial; font-size: 12px; text-anchor: middle; }
            .title { fill: #1f2937; font-family: Arial; font-size: 20px; font-weight: bold; }
            .line { stroke: #6b7280; stroke-width: 2; fill: none; }
          </style>
        </defs>
        
        <text x="600" y="30" class="title">${teamName} - Organizational Chart</text>
        <text x="600" y="50" style="fill: #6b7280; font-family: Arial; font-size: 12px; text-anchor: middle;">
          Generated on ${new Date().toLocaleDateString()}
        </text>
    `;

    let yOffset = 80;

    // Managers
    managers.forEach((manager, idx) => {
      const xOffset = 100 + idx * (boxWidth + horizontalGap);
      svg += `
        <rect x="${xOffset}" y="${yOffset}" width="${boxWidth}" height="${boxHeight}" class="manager-box" rx="5"/>
        <text x="${xOffset + boxWidth / 2}" y="${yOffset + 35}" class="text">${manager.name}</text>
        <text x="${xOffset + boxWidth / 2}" y="${yOffset + 55}" class="text" style="font-size: 10px;">Manager</text>
      `;

      // Team leads under this manager
      const managerTeamLeads = teamLeads.filter(
        tl => tl.managerId === manager.id
      );
      yOffset += verticalGap;

      managerTeamLeads.forEach((lead, leadIdx) => {
        const leadXOffset =
          xOffset +
          (leadIdx - managerTeamLeads.length / 2) * (boxWidth + horizontalGap);
        svg += `
          <line x1="${xOffset + boxWidth / 2}" y1="${yOffset - verticalGap}" x2="${leadXOffset + boxWidth / 2}" y2="${yOffset}" class="line"/>
          <rect x="${leadXOffset}" y="${yOffset}" width="${boxWidth}" height="${boxHeight}" class="lead-box" rx="5"/>
          <text x="${leadXOffset + boxWidth / 2}" y="${yOffset + 35}" class="text">${lead.name}</text>
          <text x="${leadXOffset + boxWidth / 2}" y="${yOffset + 55}" class="text" style="font-size: 10px;">Team Lead</text>
        `;

        // Agents under this team lead
        const leadAgents = agents.filter(a => a.managerId === lead.id);
        const agentYOffset = yOffset + verticalGap;

        leadAgents.forEach((agent, agentIdx) => {
          const agentXOffset =
            leadXOffset +
            (agentIdx - leadAgents.length / 2) * (boxWidth + horizontalGap);
          svg += `
            <line x1="${leadXOffset + boxWidth / 2}" y1="${yOffset}" x2="${agentXOffset + boxWidth / 2}" y2="${agentYOffset}" class="line"/>
            <rect x="${agentXOffset}" y="${agentYOffset}" width="${boxWidth}" height="${boxHeight}" class="agent-box" rx="5"/>
            <text x="${agentXOffset + boxWidth / 2}" y="${agentYOffset + 35}" class="text">${agent.name}</text>
            <text x="${agentXOffset + boxWidth / 2}" y="${agentYOffset + 55}" class="text" style="font-size: 10px;">Agent</text>
          `;
        });
      });
    });

    svg += `</svg>`;
    return svg;
  };

  const handleExportPDF = async () => {
    try {
      const svg = generateSVGOrgChart();

      // Create a canvas from SVG
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Failed to get canvas context");

      canvas.width = 1200;
      canvas.height = 800;

      // Convert SVG to image
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        // Download as PNG
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = `org-chart-${new Date().toISOString().split("T")[0]}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast.success("Org chart exported successfully");
      };

      img.src = "data:image/svg+xml;base64," + btoa(svg);
    } catch (error) {
      toast.error("Failed to export org chart");
    }
  };

  const handleExportSVG = () => {
    try {
      const svg = generateSVGOrgChart();
      const blob = new Blob([svg], { type: "image/svg+xml" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `org-chart-${new Date().toISOString().split("T")[0]}.svg`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);

      toast.success("Org chart exported as SVG");
    } catch (error) {
      toast.error("Failed to export org chart");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Export Organizational Chart
        </CardTitle>
        <CardDescription>
          Download your team hierarchy as an image or SVG file
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Button onClick={handleExportPDF} variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export as PNG
          </Button>
          <Button onClick={handleExportSVG} variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export as SVG
          </Button>
        </div>
        <p className="text-sm text-gray-600">
          {teamMembers.length} team members will be included in the
          organizational chart
        </p>
      </CardContent>
    </Card>
  );
}
