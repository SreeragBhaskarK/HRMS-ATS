import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertCircle,
  TrendingUp,
  CheckCircle,
  AlertTriangle,
  Clock,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface AnalyticsData {
  totalAttempts: number;
  successRate: number;
  partialRate: number;
  failureRate: number;
  averageAccuracy: number;
  averageParsingTime: number;
  fileTypeDistribution: Record<string, number>;
  fieldExtractionStats: Record<string, number>;
  recentErrors: Array<{ fileName: string; error: string; timestamp: Date }>;
  trendData: Record<
    string,
    { success: number; partial: number; failed: number }
  >;
}

export function ResumeAnalyticsDashboard() {
  const {
    data: analyticsData,
    isLoading,
    error,
  } = trpc.analytics.getResumeParsingAnalytics.useQuery();
  const [selectedTab, setSelectedTab] = useState("overview");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !analyticsData) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <p className="text-destructive">Failed to load analytics data</p>
          <p className="text-sm text-muted-foreground mt-2">{error?.message}</p>
        </div>
      </div>
    );
  }

  const data = analyticsData as AnalyticsData;

  // Prepare trend data for chart
  const trendChartData = Object.entries(data.trendData).map(
    ([date, stats]) => ({
      date: new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      success: stats.success,
      partial: stats.partial,
      failed: stats.failed,
    })
  );

  // Prepare file type distribution data
  const fileTypeData = Object.entries(data.fileTypeDistribution).map(
    ([type, count]) => ({
      name: type.toUpperCase(),
      value: count,
    })
  );

  // Prepare field extraction data
  const fieldExtractionData = Object.entries(data.fieldExtractionStats)
    .map(([field, accuracy]) => ({
      name: field.charAt(0).toUpperCase() + field.slice(1),
      accuracy,
    }))
    .sort((a, b) => b.accuracy - a.accuracy);

  // Success rate data for pie chart
  const successRateData = [
    { name: "Success", value: data.successRate, color: "#10b981" },
    { name: "Partial", value: data.partialRate, color: "#f59e0b" },
    { name: "Failed", value: data.failureRate, color: "#ef4444" },
  ];

  const COLORS = ["#10b981", "#f59e0b", "#ef4444"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Resume Parsing Analytics
        </h1>
        <p className="text-muted-foreground mt-2">
          Track and analyze resume parsing performance, accuracy metrics, and
          field extraction success rates.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Attempts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalAttempts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Resume parsing attempts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              Success Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {data.successRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Successful parses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Partial Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {data.partialRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Incomplete parses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600" />
              Failure Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {data.failureRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">Failed parses</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" />
              Avg Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {data.averageParsingTime}ms
            </div>
            <p className="text-xs text-muted-foreground mt-1">Per resume</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Detailed Analytics */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="fields">Field Extraction</TabsTrigger>
          <TabsTrigger value="errors">Recent Errors</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Success Rate Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Parsing Status Distribution</CardTitle>
                <CardDescription>Breakdown of parsing outcomes</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={successRateData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) =>
                        `${name}: ${value.toFixed(1)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {COLORS.map((color, index) => (
                        <Cell key={`cell-${index}`} fill={color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={value => `${value.toFixed(1)}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* File Type Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>File Type Distribution</CardTitle>
                <CardDescription>Resume formats processed</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={fileTypeData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" name="Count" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Accuracy Metrics */}
          <Card>
            <CardHeader>
              <CardTitle>Extraction Accuracy</CardTitle>
              <CardDescription>
                Overall parsing accuracy: {data.averageAccuracy.toFixed(2)}%
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div
                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${data.averageAccuracy}%` }}
                  ></div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Average extraction accuracy across all parsing attempts
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends">
          <Card>
            <CardHeader>
              <CardTitle>Parsing Trends (Last 30 Days)</CardTitle>
              <CardDescription>
                Daily breakdown of parsing outcomes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={trendChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="success"
                    stroke="#10b981"
                    name="Successful"
                  />
                  <Line
                    type="monotone"
                    dataKey="partial"
                    stroke="#f59e0b"
                    name="Partial"
                  />
                  <Line
                    type="monotone"
                    dataKey="failed"
                    stroke="#ef4444"
                    name="Failed"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Field Extraction Tab */}
        <TabsContent value="fields">
          <Card>
            <CardHeader>
              <CardTitle>Field Extraction Accuracy</CardTitle>
              <CardDescription>
                Success rate for each extracted field
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={fieldExtractionData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis dataKey="name" type="category" width={100} />
                  <Tooltip formatter={value => `${value}%`} />
                  <Bar dataKey="accuracy" fill="#06b6d4" name="Accuracy %" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recent Errors Tab */}
        <TabsContent value="errors">
          <Card>
            <CardHeader>
              <CardTitle>Recent Parsing Errors</CardTitle>
              <CardDescription>Latest 10 parsing failures</CardDescription>
            </CardHeader>
            <CardContent>
              {data.recentErrors.length === 0 ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-center">
                    <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      No parsing errors recorded
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {data.recentErrors.map((error, index) => (
                    <div
                      key={index}
                      className="border rounded-lg p-4 bg-red-50"
                    >
                      <div className="flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-red-900">
                            {error.fileName}
                          </p>
                          <p className="text-sm text-red-700 mt-1 break-words">
                            {error.error}
                          </p>
                          <p className="text-xs text-red-600 mt-2">
                            {new Date(error.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
