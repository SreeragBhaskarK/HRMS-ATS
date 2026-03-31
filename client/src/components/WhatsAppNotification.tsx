import { useEffect, useState } from "react";
import { X, Bell, AlertCircle, CheckCircle2, Info } from "lucide-react";

export interface NotificationProps {
  id: string;
  title: string;
  message: string;
  type?: "info" | "success" | "warning" | "error";
  direction?: "right-to-left" | "left-to-right";
  duration?: number;
  onClose: (id: string) => void;
}

export function WhatsAppNotification({
  id,
  title,
  message,
  type = "info",
  direction = "right-to-left",
  duration = 5000,
  onClose,
}: NotificationProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => onClose(id), 300); // Wait for animation to finish
    }, duration);

    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case "success":
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case "error":
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case "warning":
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      default:
        return <Bell className="w-5 h-5 text-blue-500" />;
    }
  };

  const getBgColor = () => {
    switch (type) {
      case "success":
        return "bg-green-50 border-green-200";
      case "error":
        return "bg-red-50 border-red-200";
      case "warning":
        return "bg-yellow-50 border-yellow-200";
      default:
        return "bg-blue-50 border-blue-200";
    }
  };

  const getTextColor = () => {
    switch (type) {
      case "success":
        return "text-green-900";
      case "error":
        return "text-red-900";
      case "warning":
        return "text-yellow-900";
      default:
        return "text-blue-900";
    }
  };

  return (
    <div
      className={`
        fixed top-4 z-50 transition-all duration-300 ease-out
        ${
          direction === "right-to-left"
            ? isVisible
              ? "right-4 opacity-100"
              : "right-[-400px] opacity-0"
            : isVisible
              ? "left-4 opacity-100"
              : "left-[-400px] opacity-0"
        }
      `}
    >
      <div
        className={`
          flex items-start gap-3 p-4 rounded-lg border shadow-lg max-w-sm
          ${getBgColor()}
        `}
      >
        <div className="flex-shrink-0 mt-0.5">{getIcon()}</div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold ${getTextColor()}`}>{title}</p>
          <p className={`text-sm mt-1 ${getTextColor()} opacity-90`}>
            {message}
          </p>
        </div>
        <button
          onClick={() => {
            setIsVisible(false);
            setTimeout(() => onClose(id), 300);
          }}
          className={`flex-shrink-0 inline-flex text-gray-400 hover:text-gray-600 focus:outline-none`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export interface NotificationContainerProps {
  notifications: NotificationProps[];
  onRemove: (id: string) => void;
}

export function NotificationContainer({
  notifications,
  onRemove,
}: NotificationContainerProps) {
  return (
    <div className="fixed top-0 right-0 left-0 pointer-events-none">
      {notifications.map(notification => (
        <div key={notification.id} className="pointer-events-auto">
          <WhatsAppNotification {...notification} onClose={onRemove} />
        </div>
      ))}
    </div>
  );
}
