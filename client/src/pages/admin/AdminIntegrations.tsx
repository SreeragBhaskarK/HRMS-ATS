import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Calendar,
  Video,
  MessageSquare,
  Mail,
  CheckCircle2,
  XCircle,
  Settings,
  ExternalLink,
  Zap,
  Phone,
  RefreshCw,
} from "lucide-react";

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  status: "connected" | "disconnected" | "coming_soon";
  category: string;
  docsUrl?: string;
  setupSteps?: string[];
  envVars?: string[];
}

const integrations: Integration[] = [
  {
    id: "google_calendar",
    name: "Google Calendar",
    description:
      "Two-way sync between CRM meetings and Google Calendar. Auto-create, update, and delete events.",
    icon: <Calendar size={24} className="text-green-600" />,
    status: "disconnected",
    category: "Calendar",
    docsUrl: "https://console.cloud.google.com",
    setupSteps: [
      "Go to Google Cloud Console and create a new project",
      "Enable the Google Calendar API",
      "Create OAuth 2.0 credentials (Web Application type)",
      "Add your CRM URL to authorized redirect URIs",
      "Copy Client ID and Client Secret to Settings → Secrets",
    ],
    envVars: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  },
  {
    id: "zoom_meetings",
    name: "Zoom Meetings",
    description:
      "Create Zoom meetings directly from CRM, assign to users, and auto-sync with calendar.",
    icon: <Video size={24} className="text-green-600" />,
    status: "disconnected",
    category: "Video Conferencing",
    docsUrl: "https://marketplace.zoom.us",
    setupSteps: [
      "Go to Zoom Marketplace and create a new app",
      "Select 'Server-to-Server OAuth' app type",
      "Note your Account ID, Client ID, and Client Secret",
      "Add required scopes: meeting:write, meeting:read",
      "Copy credentials to Settings → Secrets",
    ],
    envVars: ["ZOOM_ACCOUNT_ID", "ZOOM_CLIENT_ID", "ZOOM_CLIENT_SECRET"],
  },
  {
    id: "zoom_phone",
    name: "Zoom Phone",
    description:
      "View call logs, enable click-to-call functionality, and track phone activity in CRM.",
    icon: <Phone size={24} className="text-green-600" />,
    status: "disconnected",
    category: "Phone",
    docsUrl: "https://marketplace.zoom.us",
    setupSteps: [
      "Requires Zoom Phone license on your Zoom account",
      "Use the same Server-to-Server OAuth app as Zoom Meetings",
      "Add additional scopes: phone:read, phone:write",
    ],
    envVars: ["ZOOM_ACCOUNT_ID", "ZOOM_CLIENT_ID", "ZOOM_CLIENT_SECRET"],
  },
  {
    id: "whatsapp",
    name: "WhatsApp Business",
    description:
      "Send WhatsApp messages to leads and customers directly from the CRM.",
    icon: <MessageSquare size={24} className="text-green-500" />,
    status: "coming_soon",
    category: "Messaging",
    docsUrl: "https://developers.facebook.com/docs/whatsapp",
    setupSteps: [
      "Requires WhatsApp Business API access",
      "Create a Meta Developer account and app",
      "Configure WhatsApp Business API",
      "Add Phone Number ID and Access Token to Settings → Secrets",
    ],
    envVars: ["WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_ACCESS_TOKEN"],
  },
  {
    id: "email_smtp",
    name: "Email (SMTP)",
    description:
      "Send automated emails for notifications, invoice delivery, and lead follow-ups.",
    icon: <Mail size={24} className="text-orange-500" />,
    status: "coming_soon",
    category: "Email",
    docsUrl: "https://nodemailer.com",
    setupSteps: [
      "Configure your SMTP provider (Gmail, SendGrid, Mailgun, etc.)",
      "Add SMTP host, port, username, and password to Settings → Secrets",
      "Test email delivery from the integration settings",
    ],
    envVars: ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM"],
  },
  {
    id: "stripe",
    name: "Stripe Payments",
    description:
      "Accept card and ACH payments from customers. Fully integrated with invoicing.",
    icon: <Zap size={24} className="text-purple-600" />,
    status: "connected",
    category: "Payments",
    docsUrl: "https://dashboard.stripe.com",
  },
];

const categoryColors: Record<string, string> = {
  Calendar: "bg-green-100 text-green-700",
  "Video Conferencing": "bg-green-100 text-green-700",
  Phone: "bg-green-100 text-green-700",
  Messaging: "bg-green-100 text-green-700",
  Email: "bg-orange-100 text-orange-700",
  Payments: "bg-purple-100 text-purple-700",
};

export default function AdminIntegrations() {
  const [selected, setSelected] = useState<Integration | null>(null);

  const handleSetup = (integration: Integration) => {
    if (integration.status === "coming_soon") {
      toast.info(`${integration.name} integration is coming soon!`);
      return;
    }
    setSelected(integration);
  };

  const connected = integrations.filter(i => i.status === "connected");
  const available = integrations.filter(i => i.status !== "connected");

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Integrations</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Connect third-party services to extend your CRM
          </p>
        </div>

        {/* Connected */}
        {connected.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              Connected
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {connected.map(integration => (
                <Card
                  key={integration.id}
                  className="border-green-200 bg-green-50/30"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-white border border-border flex items-center justify-center shadow-sm">
                          {integration.icon}
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-foreground">
                            {integration.name}
                          </div>
                          <span
                            className={`text-xs font-medium px-1.5 py-0.5 rounded ${categoryColors[integration.category]}`}
                          >
                            {integration.category}
                          </span>
                        </div>
                      </div>
                      <CheckCircle2
                        size={18}
                        className="text-green-600 flex-shrink-0"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                      {integration.description}
                    </p>
                    <div className="flex gap-2 mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-xs"
                        onClick={() =>
                          toast.info("Integration settings coming soon")
                        }
                      >
                        <Settings size={12} className="mr-1" />
                        Configure
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Available */}
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            Available Integrations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {available.map(integration => (
              <Card
                key={integration.id}
                className={
                  integration.status === "coming_soon" ? "opacity-70" : ""
                }
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                        {integration.icon}
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-foreground">
                          {integration.name}
                        </div>
                        <span
                          className={`text-xs font-medium px-1.5 py-0.5 rounded ${categoryColors[integration.category]}`}
                        >
                          {integration.category}
                        </span>
                      </div>
                    </div>
                    {integration.status === "coming_soon" ? (
                      <Badge variant="secondary" className="text-xs">
                        Soon
                      </Badge>
                    ) : (
                      <XCircle
                        size={18}
                        className="text-muted-foreground flex-shrink-0"
                      />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                    {integration.description}
                  </p>
                  <div className="flex gap-2 mt-3">
                    <Button
                      size="sm"
                      variant={
                        integration.status === "coming_soon"
                          ? "secondary"
                          : "default"
                      }
                      className="flex-1 text-xs"
                      onClick={() => handleSetup(integration)}
                    >
                      {integration.status === "coming_soon"
                        ? "Coming Soon"
                        : "Set Up"}
                    </Button>
                    {integration.docsUrl &&
                      integration.status !== "coming_soon" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() =>
                            window.open(integration.docsUrl, "_blank")
                          }
                        >
                          <ExternalLink size={12} />
                        </Button>
                      )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Setup Dialog */}
        <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {selected?.icon}
                Set Up {selected?.name}
              </DialogTitle>
            </DialogHeader>
            {selected && (
              <div className="space-y-4 py-2">
                <p className="text-sm text-muted-foreground">
                  {selected.description}
                </p>

                <div className="bg-muted/40 rounded-lg p-4 space-y-3">
                  <div className="text-sm font-semibold text-foreground">
                    Setup Steps
                  </div>
                  <ol className="space-y-2">
                    {selected.setupSteps?.map((step, i) => (
                      <li
                        key={i}
                        className="flex gap-2 text-sm text-muted-foreground"
                      >
                        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                          {i + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                {selected.envVars && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <div className="text-xs font-semibold text-amber-800 mb-2">
                      Required Environment Variables
                    </div>
                    <div className="space-y-1">
                      {selected.envVars.map(v => (
                        <code
                          key={v}
                          className="block text-xs bg-amber-100 text-amber-900 px-2 py-1 rounded font-mono"
                        >
                          {v}
                        </code>
                      ))}
                    </div>
                    <p className="text-xs text-amber-700 mt-2">
                      Add these in <strong>Settings → Secrets</strong> in the
                      Management UI.
                    </p>
                  </div>
                )}

                {selected.docsUrl && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => window.open(selected.docsUrl, "_blank")}
                  >
                    <ExternalLink size={14} className="mr-2" />
                    Open {selected.name} Developer Console
                  </Button>
                )}
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  toast.success(
                    "Once you add the API keys in Settings → Secrets, the integration will activate automatically."
                  );
                  setSelected(null);
                }}
              >
                <RefreshCw size={14} className="mr-1.5" />
                Mark as Configured
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
