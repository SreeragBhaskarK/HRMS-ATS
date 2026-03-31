import { CRMLayout } from "@/components/CRMLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Bell, BellOff, CheckCheck } from "lucide-react";
import { toast } from "sonner";

const typeColors: Record<string, string> = {
  info: "bg-green-50 border-green-200 text-green-700",
  success: "bg-green-50 border-green-200 text-green-700",
  warning: "bg-amber-50 border-amber-200 text-amber-700",
  error: "bg-red-50 border-red-200 text-red-700",
};

export default function NotificationsPage() {
  const {
    data: notifications,
    isLoading,
    refetch,
  } = trpc.notifications.list.useQuery();
  const markReadMutation = trpc.notifications.markRead.useMutation({
    onSuccess: () => refetch(),
  });
  const markAllReadMutation = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => {
      toast.success("All marked as read");
      refetch();
    },
  });

  const unreadCount =
    (notifications as any[])?.filter((n: any) => !n.isRead).length ?? 0;

  return (
    <CRMLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Notifications
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                : "All caught up!"}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllReadMutation.mutate()}
            >
              <CheckCheck size={14} className="mr-1.5" />
              Mark All Read
            </Button>
          )}
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Bell size={16} />
              All Notifications ({(notifications as any[])?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : (
              <div className="divide-y divide-border">
                {(notifications as any[])?.map((n: any) => (
                  <div
                    key={n.id}
                    className={`px-4 py-4 flex items-start gap-3 transition-colors ${!n.isRead ? "bg-primary/3" : "hover:bg-muted/30"}`}
                  >
                    <div
                      className={`mt-0.5 p-1.5 rounded-lg border flex-shrink-0 ${typeColors[n.type] ?? typeColors.info}`}
                    >
                      <Bell size={13} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div
                            className={`text-sm font-medium ${!n.isRead ? "text-foreground" : "text-muted-foreground"}`}
                          >
                            {n.title}
                          </div>
                          <div className="text-sm text-muted-foreground mt-0.5">
                            {n.message}
                          </div>
                        </div>
                        {!n.isRead && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 flex-shrink-0 text-xs"
                            onClick={() =>
                              markReadMutation.mutate({ id: n.id })
                            }
                          >
                            Mark read
                          </Button>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1.5">
                        {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </div>
                    {!n.isRead && (
                      <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />
                    )}
                  </div>
                ))}
                {(!notifications || (notifications as any[]).length === 0) && (
                  <div className="py-16 text-center">
                    <BellOff
                      size={32}
                      className="text-muted-foreground mx-auto mb-3"
                    />
                    <div className="text-muted-foreground">
                      No notifications yet
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </CRMLayout>
  );
}
