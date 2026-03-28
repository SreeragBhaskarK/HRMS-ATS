import { createContext, useContext, useState, useCallback } from "react";
import { nanoid } from "nanoid";

export interface Notification {
  id: string;
  title: string;
  message: string;
  type?: "info" | "success" | "warning" | "error";
  direction?: "right-to-left" | "left-to-right";
  duration?: number;
}

interface NotificationContextType {
  notifications: Notification[];
  addNotification: (
    title: string,
    message: string,
    options?: {
      type?: "info" | "success" | "warning" | "error";
      direction?: "right-to-left" | "left-to-right";
      duration?: number;
    }
  ) => string;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = useCallback(
    (
      title: string,
      message: string,
      options?: {
        type?: "info" | "success" | "warning" | "error";
        direction?: "right-to-left" | "left-to-right";
        duration?: number;
      }
    ) => {
      const id = nanoid();
      const notification: Notification = {
        id,
        title,
        message,
        type: options?.type || "info",
        direction: options?.direction || "right-to-left",
        duration: options?.duration || 5000,
      };

      setNotifications((prev) => [...prev, notification]);
      return id;
    },
    []
  );

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        addNotification,
        removeNotification,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within NotificationProvider"
    );
  }
  return context;
}
