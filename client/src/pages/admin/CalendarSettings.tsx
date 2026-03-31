import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Lock, Globe, Users, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

export default function CalendarSettings() {
  const [isPublic, setIsPublic] = useState(false);
  const [showBusyOnly, setShowBusyOnly] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [shareEmail, setShareEmail] = useState("");
  const [sharePermission, setSharePermission] = useState<"view" | "edit">(
    "view"
  );
  const [sharedUsers, setSharedUsers] = useState<
    Array<{ email: string; permission: "view" | "edit" }>
  >([]);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveVisibility = async () => {
    try {
      setIsSaving(true);
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 500));
      toast.success("Calendar visibility settings saved!");
    } catch (error) {
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddShare = () => {
    if (!shareEmail.trim()) {
      toast.error("Please enter an email address");
      return;
    }

    if (sharedUsers.some(u => u.email === shareEmail)) {
      toast.error("This user is already shared with");
      return;
    }

    setSharedUsers([
      ...sharedUsers,
      { email: shareEmail, permission: sharePermission },
    ]);
    setShareEmail("");
    toast.success(`Calendar shared with ${shareEmail}`);
  };

  const handleRemoveShare = (email: string) => {
    setSharedUsers(sharedUsers.filter(u => u.email !== email));
    toast.success(`Removed ${email} from shared calendars`);
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Calendar Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage your calendar visibility and sharing preferences
        </p>
      </div>

      {/* Calendar Visibility Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe size={20} />
            Calendar Visibility
          </CardTitle>
          <CardDescription>Control who can see your calendar</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Public/Private Toggle */}
          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition">
            <div className="flex items-center gap-3">
              {isPublic ? (
                <Globe size={20} className="text-blue-500" />
              ) : (
                <Lock size={20} className="text-gray-500" />
              )}
              <div>
                <p className="font-medium">
                  {isPublic ? "Public Calendar" : "Private Calendar"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {isPublic
                    ? "All staff can view your calendar"
                    : "Only shared users can view your calendar"}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsPublic(!isPublic)}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                isPublic ? "bg-blue-500" : "bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  isPublic ? "translate-x-7" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Busy Only Privacy Mode */}
          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition">
            <div className="flex items-center gap-3">
              {showBusyOnly ? (
                <Eye size={20} className="text-amber-500" />
              ) : (
                <EyeOff size={20} className="text-gray-500" />
              )}
              <div>
                <p className="font-medium">Show Busy Time Only</p>
                <p className="text-sm text-muted-foreground">
                  {showBusyOnly
                    ? "Others see only busy/free status, not event details"
                    : "Others see full event details"}
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowBusyOnly(!showBusyOnly)}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                showBusyOnly ? "bg-amber-500" : "bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  showBusyOnly ? "translate-x-7" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <Button
            onClick={handleSaveVisibility}
            disabled={isSaving}
            className="w-full"
          >
            {isSaving ? "Saving..." : "Save Visibility Settings"}
          </Button>
        </CardContent>
      </Card>

      {/* Calendar Sharing Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users size={20} />
            Share Calendar
          </CardTitle>
          <CardDescription>
            Share your calendar with specific team members
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => setIsShareDialogOpen(true)}
            variant="outline"
            className="w-full"
          >
            + Add Person to Share
          </Button>

          {/* Shared Users List */}
          {sharedUsers.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Shared with:</p>
              {sharedUsers.map(user => (
                <div
                  key={user.email}
                  className="flex items-center justify-between p-3 border rounded-lg bg-accent/50"
                >
                  <div>
                    <p className="font-medium text-sm">{user.email}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {user.permission} access
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveShare(user.email)}
                    className="text-red-500 hover:text-red-700"
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}

          {sharedUsers.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <p>No users shared yet. Click above to add someone.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Share Dialog */}
      <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share Calendar</DialogTitle>
            <DialogDescription>
              Add a team member to view or edit your calendar
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Email Address</label>
              <Input
                placeholder="colleague@company.com"
                value={shareEmail}
                onChange={e => setShareEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Permission Level</label>
              <select
                value={sharePermission}
                onChange={e =>
                  setSharePermission(e.target.value as "view" | "edit")
                }
                className="w-full px-3 py-2 border rounded-lg bg-background"
              >
                <option value="view">View Only (can see events)</option>
                <option value="edit">
                  Can Edit (can create/modify events)
                </option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsShareDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleAddShare}>Share Calendar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
