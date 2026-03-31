import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bell, User, Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

export function Settings() {
  const { user, refetch: refetchUser } = useAuth();
  const [notificationPreference, setNotificationPreference] = useState<string>(
    user?.notificationPreference || "right-to-left"
  );
  const [isSaving, setIsSaving] = useState(false);

  const updateUserMutation =
    trpc.users.updateNotificationPreference.useMutation();

  useEffect(() => {
    if (user?.notificationPreference) {
      setNotificationPreference(user.notificationPreference);
    }
  }, [user?.notificationPreference]);

  const handleSaveNotificationPreference = async () => {
    if (!user) return;

    setIsSaving(true);
    try {
      await updateUserMutation.mutateAsync({
        userId: user.id,
        notificationPreference: notificationPreference as
          | "right-to-left"
          | "left-to-right"
          | "bell-only",
      });

      // Refetch user to update context
      await refetchUser();

      toast.success("Notification preference updated successfully!");
    } catch (error) {
      console.error("Failed to update preference:", error);
      toast.error("Failed to update notification preference");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <SettingsIcon className="w-8 h-8" />
            Settings
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your preferences and account settings
          </p>
        </div>

        <Tabs defaultValue="notifications" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger
              value="notifications"
              className="flex items-center gap-2"
            >
              <Bell className="w-4 h-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="account" className="flex items-center gap-2">
              <User className="w-4 h-4" />
              Account
            </TabsTrigger>
            <TabsTrigger
              value="preferences"
              className="flex items-center gap-2"
            >
              <SettingsIcon className="w-4 h-4" />
              Preferences
            </TabsTrigger>
          </TabsList>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Notification Style</CardTitle>
                <CardDescription>
                  Choose how you want to receive toast notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <RadioGroup
                  value={notificationPreference}
                  onValueChange={setNotificationPreference}
                >
                  {/* Right-to-Left Option */}
                  <div className="flex items-start space-x-3 p-4 border border-border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer">
                    <RadioGroupItem
                      value="right-to-left"
                      id="rtl"
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="rtl"
                        className="cursor-pointer font-semibold"
                      >
                        Right-to-Left (Default)
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Notifications slide in from the right side like WhatsApp
                        messages
                      </p>
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-900 flex items-center gap-2">
                        <Bell className="w-4 h-4 text-blue-500" />
                        <span>Preview: Notification slides from right →</span>
                      </div>
                    </div>
                  </div>

                  {/* Left-to-Right Option */}
                  <div className="flex items-start space-x-3 p-4 border border-border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer">
                    <RadioGroupItem
                      value="left-to-right"
                      id="ltr"
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="ltr"
                        className="cursor-pointer font-semibold"
                      >
                        Left-to-Right
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Notifications slide in from the left side
                      </p>
                      <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-900 flex items-center gap-2">
                        <span>← Notification slides from left</span>
                        <Bell className="w-4 h-4 text-green-500" />
                      </div>
                    </div>
                  </div>

                  {/* Bell Only Option */}
                  <div className="flex items-start space-x-3 p-4 border border-border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer">
                    <RadioGroupItem
                      value="bell-only"
                      id="bell"
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="bell"
                        className="cursor-pointer font-semibold"
                      >
                        Bell Icon Only
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        No toast notifications, only notifications in the bell
                        icon
                      </p>
                      <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded text-sm text-purple-900 flex items-center gap-2">
                        <Bell className="w-4 h-4 text-purple-500" />
                        <span>Notifications appear only in the bell icon</span>
                      </div>
                    </div>
                  </div>
                </RadioGroup>

                <Button
                  onClick={handleSaveNotificationPreference}
                  disabled={
                    isSaving ||
                    notificationPreference === user?.notificationPreference
                  }
                  className="w-full"
                >
                  {isSaving ? "Saving..." : "Save Preference"}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notification Events</CardTitle>
                <CardDescription>
                  You receive notifications for these events
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-semibold">Lead Edit Lock</p>
                    <p className="text-sm text-muted-foreground">
                      When someone starts editing a lead you're viewing
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-green-600">
                    Enabled
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-semibold">Lead Assignment</p>
                    <p className="text-sm text-muted-foreground">
                      When you're assigned to a lead
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-green-600">
                    Enabled
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-semibold">Assignment Changes</p>
                    <p className="text-sm text-muted-foreground">
                      When lead assignments change
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-green-600">
                    Enabled
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Account Tab */}
          <TabsContent value="account" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
                <CardDescription>Your account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-semibold">Name</Label>
                    <p className="text-foreground mt-1">
                      {user?.name || "Not set"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Email</Label>
                    <p className="text-foreground mt-1">
                      {user?.email || "Not set"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Phone</Label>
                    <p className="text-foreground mt-1">
                      {user?.phone || "Not set"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Role</Label>
                    <p className="text-foreground mt-1 capitalize">
                      {user?.role || "Not set"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Preferences Tab */}
          <TabsContent value="preferences" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Coming Soon</CardTitle>
                <CardDescription>
                  Additional preference options will be available soon
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Check back later for more customization options.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
