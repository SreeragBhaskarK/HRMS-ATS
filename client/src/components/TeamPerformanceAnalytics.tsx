import { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { TrendingUp, Users, Target, DollarSign } from "lucide-react";

interface TeamMember {
  id: number;
  name: string;
  role: string;
  leads?: number;
  conversions?: number;
  totalValue?: number;
}

interface TeamPerformanceAnalyticsProps {
  teamMembers: TeamMember[];
  leads: any[];
}

export function TeamPerformanceAnalytics({
  teamMembers,
  leads,
}: TeamPerformanceAnalyticsProps) {
  const analytics = useMemo(() => {
    const memberStats = teamMembers.map(member => {
      const memberLeads = leads.filter(l => l.assignedToId === member.id);
      const conversions = memberLeads.filter(l => l.status === "won").length;
      const totalValue = memberLeads.reduce(
        (sum, l) => sum + (parseFloat(l.value) || 0),
        0
      );
      const conversionRate =
        memberLeads.length > 0 ? (conversions / memberLeads.length) * 100 : 0;

      return {
        name: member.name,
        leads: memberLeads.length,
        conversions,
        totalValue,
        conversionRate: Math.round(conversionRate),
        avgDealSize:
          memberLeads.length > 0
            ? Math.round(totalValue / memberLeads.length)
            : 0,
      };
    });

    const totalLeads = leads.length;
    const totalConversions = leads.filter(l => l.status === "won").length;
    const totalValue = leads.reduce(
      (sum, l) => sum + (parseFloat(l.value) || 0),
      0
    );
    const avgConversionRate =
      totalLeads > 0 ? (totalConversions / totalLeads) * 100 : 0;

    return {
      memberStats,
      summary: {
        totalLeads,
        totalConversions,
        totalValue,
        avgConversionRate: Math.round(avgConversionRate),
      },
    };
  }, [teamMembers, leads]);

  const COLORS = [
    "#3b82f6",
    "#8b5cf6",
    "#ec4899",
    "#f59e0b",
    "#10b981",
    "#06b6d4",
  ];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Target className="h-4 w-4" />
              Total Leads
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.summary.totalLeads}
            </div>
            <p className="text-xs text-gray-500">Across all team members</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Conversions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {analytics.summary.totalConversions}
            </div>
            <p className="text-xs text-gray-500">
              {analytics.summary.avgConversionRate}% conversion rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Total Value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              ${analytics.summary.totalValue.toLocaleString()}
            </div>
            <p className="text-xs text-gray-500">Pipeline value</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Team Size
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teamMembers.length}</div>
            <p className="text-xs text-gray-500">Active team members</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lead Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Lead Distribution by Team Member</CardTitle>
            <CardDescription>Number of leads per team member</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.memberStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                />
                <YAxis />
                <Tooltip />
                <Bar dataKey="leads" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Conversion Rate */}
        <Card>
          <CardHeader>
            <CardTitle>Conversion Rate by Team Member</CardTitle>
            <CardDescription>
              Percentage of leads converted to won
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analytics.memberStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="conversionRate"
                  stroke="#10b981"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Average Deal Size */}
        <Card>
          <CardHeader>
            <CardTitle>Average Deal Size</CardTitle>
            <CardDescription>
              Average value per lead by team member
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.memberStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                />
                <YAxis />
                <Tooltip formatter={value => `$${value.toLocaleString()}`} />
                <Bar dataKey="avgDealSize" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Conversion Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Conversion Distribution</CardTitle>
            <CardDescription>Won vs Open leads by team member</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: "Won", value: analytics.summary.totalConversions },
                    {
                      name: "Open",
                      value:
                        analytics.summary.totalLeads -
                        analytics.summary.totalConversions,
                    },
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#ef4444" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Table */}
      <Card>
        <CardHeader>
          <CardTitle>Team Member Performance</CardTitle>
          <CardDescription>
            Detailed metrics for each team member
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-semibold">Name</th>
                  <th className="text-center py-3 px-4 font-semibold">Leads</th>
                  <th className="text-center py-3 px-4 font-semibold">
                    Conversions
                  </th>
                  <th className="text-center py-3 px-4 font-semibold">
                    Conv. Rate
                  </th>
                  <th className="text-right py-3 px-4 font-semibold">
                    Total Value
                  </th>
                  <th className="text-right py-3 px-4 font-semibold">
                    Avg Deal
                  </th>
                </tr>
              </thead>
              <tbody>
                {analytics.memberStats.map((member, idx) => (
                  <tr key={idx} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">{member.name}</td>
                    <td className="text-center py-3 px-4">{member.leads}</td>
                    <td className="text-center py-3 px-4 text-green-600 font-semibold">
                      {member.conversions}
                    </td>
                    <td className="text-center py-3 px-4">
                      {member.conversionRate}%
                    </td>
                    <td className="text-right py-3 px-4 font-semibold">
                      ${member.totalValue.toLocaleString()}
                    </td>
                    <td className="text-right py-3 px-4">
                      ${member.avgDealSize.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
