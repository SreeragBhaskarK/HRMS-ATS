import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Calendar,
  Video,
  Zap,
  Phone,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface IntegrationConfig {
  googleCalendar: {
    clientId: string;
    clientSecret: string;
  };
  zoom: {
    accountId: string;
    clientId: string;
    clientSecret: string;
  };
  stripe: {
    publishableKey: string;
    secretKey: string;
  };
}

interface ConnectionStatus {
  status: "success" | "error" | "idle";
  message: string;
}

export default function AdminIntegrationSettings() {
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [testingConnection, setTestingConnection] = useState<
    Record<string, boolean>
  >({});
  const [connectionStatus, setConnectionStatus] = useState<
    Record<string, ConnectionStatus>
  >({
    google_calendar: { status: "idle", message: "" },
    zoom: { status: "idle", message: "" },
    stripe: { status: "idle", message: "" },
  });
  const [config, setConfig] = useState<IntegrationConfig>({
    googleCalendar: { clientId: "", clientSecret: "" },
    zoom: { accountId: "", clientId: "", clientSecret: "" },
    stripe: { publishableKey: "", secretKey: "" },
  });

  // Fetch integration settings from backend
  const { data: settings, isLoading } =
    trpc.admin.getIntegrationSettings.useQuery();
  const updateSettingsMutation =
    trpc.admin.updateIntegrationSettings.useMutation();
  const testConnectionMutation =
    trpc.admin.testIntegrationConnection.useMutation();

  useEffect(() => {
    if (settings) {
      setConfig(settings);
    }
  }, [settings]);

  const handleInputChange = (
    category: keyof IntegrationConfig,
    field: string,
    value: string
  ) => {
    setConfig(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [field]: value,
      },
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await updateSettingsMutation.mutateAsync(config);
      toast.success("Integration settings saved successfully!");
    } catch (error) {
      toast.error("Failed to save integration settings");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async (service: string) => {
    setTestingConnection(prev => ({ ...prev, [service]: true }));
    try {
      const result = await testConnectionMutation.mutateAsync({ service });
      setConnectionStatus(prev => ({
        ...prev,
        [service]: {
          status: result.success ? "success" : "error",
          message: result.message,
        },
      }));
      if (result.success) {
        toast.success(`${service} connection successful!`);
      } else {
        toast.error(`${service} connection failed: ${result.message}`);
      }
    } catch (error: any) {
      setConnectionStatus(prev => ({
        ...prev,
        [service]: {
          status: "error",
          message: error.message || "Connection test failed",
        },
      }));
      toast.error(`Failed to test ${service} connection`);
    } finally {
      setTestingConnection(prev => ({ ...prev, [service]: false }));
    }
  };

  const toggleShowSecret = (key: string) => {
    setShowSecrets(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  if (isLoading) {
    return (
      <CRMLayout>
        <div className="p-6">
          <div className="flex items-center justify-center h-96">
            <RefreshCw className="animate-spin text-green-600" size={32} />
          </div>
        </div>
      </CRMLayout>
    );
  }

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Integration Settings
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Configure API keys and credentials for third-party integrations
          </p>
        </div>

        <Tabs defaultValue="google_calendar" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger
              value="google_calendar"
              className="flex items-center gap-2"
            >
              <Calendar size={16} />
              Google Calendar
            </TabsTrigger>
            <TabsTrigger value="zoom" className="flex items-center gap-2">
              <Video size={16} />
              Zoom
            </TabsTrigger>
            <TabsTrigger value="stripe" className="flex items-center gap-2">
              <Zap size={16} />
              Stripe
            </TabsTrigger>
          </TabsList>

          {/* Google Calendar */}
          <TabsContent value="google_calendar">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="text-green-600" size={20} />
                  Google Calendar Configuration
                </CardTitle>
                <CardDescription>
                  Add your Google Cloud credentials to enable calendar
                  synchronization
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="google_client_id">Client ID</Label>
                  <Input
                    id="google_client_id"
                    placeholder="Enter your Google Client ID"
                    value={config.googleCalendar.clientId}
                    onChange={e =>
                      handleInputChange(
                        "googleCalendar",
                        "clientId",
                        e.target.value
                      )
                    }
                    className="font-mono text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="google_client_secret">Client Secret</Label>
                  <div className="flex gap-2">
                    <Input
                      id="google_client_secret"
                      type={showSecrets["google_secret"] ? "text" : "password"}
                      placeholder="Enter your Google Client Secret"
                      value={config.googleCalendar.clientSecret}
                      onChange={e =>
                        handleInputChange(
                          "googleCalendar",
                          "clientSecret",
                          e.target.value
                        )
                      }
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowSecret("google_secret")}
                    >
                      {showSecrets["google_secret"] ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Connection Status */}
                {connectionStatus.google_calendar.status !== "idle" && (
                  <div
                    className={`flex items-start gap-3 p-3 rounded-lg ${
                      connectionStatus.google_calendar.status === "success"
                        ? "bg-green-50 border border-green-200"
                        : "bg-red-50 border border-red-200"
                    }`}
                  >
                    {connectionStatus.google_calendar.status === "success" ? (
                      <CheckCircle2
                        className="text-green-600 flex-shrink-0 mt-0.5"
                        size={18}
                      />
                    ) : (
                      <AlertCircle
                        className="text-red-600 flex-shrink-0 mt-0.5"
                        size={18}
                      />
                    )}
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          connectionStatus.google_calendar.status === "success"
                            ? "text-green-800"
                            : "text-red-800"
                        }`}
                      >
                        {connectionStatus.google_calendar.status === "success"
                          ? "Connected"
                          : "Connection Failed"}
                      </p>
                      <p
                        className={`text-xs ${
                          connectionStatus.google_calendar.status === "success"
                            ? "text-green-700"
                            : "text-red-700"
                        }`}
                      >
                        {connectionStatus.google_calendar.message}
                      </p>
                    </div>
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
                  <p className="font-semibold mb-1">
                    How to get your credentials:
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-xs">
                    <li>
                      Go to{" "}
                      <a
                        href="https://console.cloud.google.com"
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-semibold"
                      >
                        Google Cloud Console
                      </a>
                    </li>
                    <li>Create a new project or select existing one</li>
                    <li>Enable Google Calendar API</li>
                    <li>Create OAuth 2.0 credentials (Web Application)</li>
                    <li>Copy Client ID and Client Secret below</li>
                  </ol>
                </div>

                <Button
                  onClick={() => handleTestConnection("google_calendar")}
                  disabled={
                    testingConnection.google_calendar ||
                    !config.googleCalendar.clientId ||
                    !config.googleCalendar.clientSecret
                  }
                  variant="outline"
                  className="w-full"
                >
                  {testingConnection.google_calendar
                    ? "Testing Connection..."
                    : "Test Connection"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Zoom */}
          <TabsContent value="zoom">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Video className="text-green-600" size={20} />
                  Zoom Configuration
                </CardTitle>
                <CardDescription>
                  Add your Zoom Server-to-Server OAuth credentials
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="zoom_account_id">Account ID</Label>
                  <Input
                    id="zoom_account_id"
                    placeholder="Enter your Zoom Account ID"
                    value={config.zoom.accountId}
                    onChange={e =>
                      handleInputChange("zoom", "accountId", e.target.value)
                    }
                    className="font-mono text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="zoom_client_id">Client ID</Label>
                  <Input
                    id="zoom_client_id"
                    placeholder="Enter your Zoom Client ID"
                    value={config.zoom.clientId}
                    onChange={e =>
                      handleInputChange("zoom", "clientId", e.target.value)
                    }
                    className="font-mono text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="zoom_client_secret">Client Secret</Label>
                  <div className="flex gap-2">
                    <Input
                      id="zoom_client_secret"
                      type={showSecrets["zoom_secret"] ? "text" : "password"}
                      placeholder="Enter your Zoom Client Secret"
                      value={config.zoom.clientSecret}
                      onChange={e =>
                        handleInputChange(
                          "zoom",
                          "clientSecret",
                          e.target.value
                        )
                      }
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowSecret("zoom_secret")}
                    >
                      {showSecrets["zoom_secret"] ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Connection Status */}
                {connectionStatus.zoom.status !== "idle" && (
                  <div
                    className={`flex items-start gap-3 p-3 rounded-lg ${
                      connectionStatus.zoom.status === "success"
                        ? "bg-green-50 border border-green-200"
                        : "bg-red-50 border border-red-200"
                    }`}
                  >
                    {connectionStatus.zoom.status === "success" ? (
                      <CheckCircle2
                        className="text-green-600 flex-shrink-0 mt-0.5"
                        size={18}
                      />
                    ) : (
                      <AlertCircle
                        className="text-red-600 flex-shrink-0 mt-0.5"
                        size={18}
                      />
                    )}
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          connectionStatus.zoom.status === "success"
                            ? "text-green-800"
                            : "text-red-800"
                        }`}
                      >
                        {connectionStatus.zoom.status === "success"
                          ? "Connected"
                          : "Connection Failed"}
                      </p>
                      <p
                        className={`text-xs ${
                          connectionStatus.zoom.status === "success"
                            ? "text-green-700"
                            : "text-red-700"
                        }`}
                      >
                        {connectionStatus.zoom.message}
                      </p>
                    </div>
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
                  <p className="font-semibold mb-1">
                    How to get your credentials:
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-xs">
                    <li>
                      Go to{" "}
                      <a
                        href="https://marketplace.zoom.us"
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-semibold"
                      >
                        Zoom Marketplace
                      </a>
                    </li>
                    <li>Create a new app (Server-to-Server OAuth)</li>
                    <li>Copy Account ID, Client ID, and Client Secret</li>
                    <li>Add required scopes: meeting:write, meeting:read</li>
                  </ol>
                </div>

                <Button
                  onClick={() => handleTestConnection("zoom")}
                  disabled={
                    testingConnection.zoom ||
                    !config.zoom.accountId ||
                    !config.zoom.clientId ||
                    !config.zoom.clientSecret
                  }
                  variant="outline"
                  className="w-full"
                >
                  {testingConnection.zoom
                    ? "Testing Connection..."
                    : "Test Connection"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Stripe */}
          <TabsContent value="stripe">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="text-purple-600" size={20} />
                  Stripe Configuration
                </CardTitle>
                <CardDescription>
                  Add your Stripe API keys for payment processing
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="stripe_publishable_key">
                    Publishable Key
                  </Label>
                  <Input
                    id="stripe_publishable_key"
                    placeholder="pk_live_... or pk_test_..."
                    value={config.stripe.publishableKey}
                    onChange={e =>
                      handleInputChange(
                        "stripe",
                        "publishableKey",
                        e.target.value
                      )
                    }
                    className="font-mono text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stripe_secret_key">Secret Key</Label>
                  <div className="flex gap-2">
                    <Input
                      id="stripe_secret_key"
                      type={showSecrets["stripe_secret"] ? "text" : "password"}
                      placeholder="sk_live_... or sk_test_..."
                      value={config.stripe.secretKey}
                      onChange={e =>
                        handleInputChange("stripe", "secretKey", e.target.value)
                      }
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowSecret("stripe_secret")}
                    >
                      {showSecrets["stripe_secret"] ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Connection Status */}
                {connectionStatus.stripe.status !== "idle" && (
                  <div
                    className={`flex items-start gap-3 p-3 rounded-lg ${
                      connectionStatus.stripe.status === "success"
                        ? "bg-green-50 border border-green-200"
                        : "bg-red-50 border border-red-200"
                    }`}
                  >
                    {connectionStatus.stripe.status === "success" ? (
                      <CheckCircle2
                        className="text-green-600 flex-shrink-0 mt-0.5"
                        size={18}
                      />
                    ) : (
                      <AlertCircle
                        className="text-red-600 flex-shrink-0 mt-0.5"
                        size={18}
                      />
                    )}
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          connectionStatus.stripe.status === "success"
                            ? "text-green-800"
                            : "text-red-800"
                        }`}
                      >
                        {connectionStatus.stripe.status === "success"
                          ? "Connected"
                          : "Connection Failed"}
                      </p>
                      <p
                        className={`text-xs ${
                          connectionStatus.stripe.status === "success"
                            ? "text-green-700"
                            : "text-red-700"
                        }`}
                      >
                        {connectionStatus.stripe.message}
                      </p>
                    </div>
                  </div>
                )}

                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm text-purple-800">
                  <p className="font-semibold mb-1">How to get your keys:</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs">
                    <li>
                      Go to{" "}
                      <a
                        href="https://dashboard.stripe.com"
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-semibold"
                      >
                        Stripe Dashboard
                      </a>
                    </li>
                    <li>Navigate to Developers → API Keys</li>
                    <li>Copy Publishable Key and Secret Key</li>
                    <li>
                      Use test keys for development, live keys for production
                    </li>
                  </ol>
                </div>

                <Button
                  onClick={() => handleTestConnection("stripe")}
                  disabled={
                    testingConnection.stripe ||
                    !config.stripe.publishableKey ||
                    !config.stripe.secretKey
                  }
                  variant="outline"
                  className="w-full"
                >
                  {testingConnection.stripe
                    ? "Testing Connection..."
                    : "Test Connection"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Save Button */}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => window.location.reload()}>
            <RefreshCw size={16} className="mr-2" />
            Reset
          </Button>
          <Button onClick={handleSave} disabled={loading} className="gap-2">
            <Save size={16} />
            {loading ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>
    </CRMLayout>
  );
}
