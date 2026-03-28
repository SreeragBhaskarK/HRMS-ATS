import { useCallback } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

export type NotificationType = "info" | "success" | "warning" | "error";
export type NotificationDirection = "right-to-left" | "left-to-right" | "bell-only";

export interface SendNotificationParams {
  title: string;
  message: string;
  type?: NotificationType;
  duration?: number;
}

/**
 * Hook to send notifications based on user preferences
 * 
 * User preferences:
 * - "right-to-left": Show toast notification sliding from right to left
 * - "left-to-right": Show toast notification sliding from left to right
 * - "bell-only": Only show in bell icon, no toast
 * 
 * All notifications are always sent to the bell icon regardless of preference
 */
export function useNotificationService() {
  const { user } = useAuth();
  const createNotification = trpc.notifications.create.useMutation();

  const sendNotification = useCallback(
    async (params: SendNotificationParams) => {
      if (!user) return;

      try {
        // Always send to bell icon
        await createNotification.mutateAsync({
          userId: user.id,
          title: params.title,
          content: params.message,
          type: params.type || "info",
          isRead: false,
        });

        // Return notification preference for UI to decide on toast
        return {
          preference: user.notificationPreference || "right-to-left",
          shouldShowToast:
            user.notificationPreference !== "bell-only",
          direction: user.notificationPreference as NotificationDirection,
        };
      } catch (error) {
        console.error("Failed to send notification:", error);
      }
    },
    [user, createNotification]
  );

  return { sendNotification };
}
