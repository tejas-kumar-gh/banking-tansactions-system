
import { createContext, useCallback, useMemo, useState } from 'react';

export const NotificationContext = createContext(null);

// Provides a global toast notification queue with auto-dismissal helpers.
export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const dismissNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Appends a notification item and schedules automatic removal when duration > 0.
  const addNotification = useCallback(
    ({ type = 'info', title, message, duration = 5000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      setNotifications((prev) => [
        ...prev,
        { id, type, title, message, duration },
      ]);

      if (duration > 0) {
        setTimeout(() => {
          setNotifications((prev) =>
            prev.filter((item) => item.id !== id)
          );
        }, duration);
      }

      return id;
    },
    []
  );

  const notify = useMemo(
    () => ({
      success: (message, title) =>
        addNotification({ type: 'success', title, message }),
      error: (message, title) =>
        addNotification({ type: 'error', title, message }),
      warning: (message, title) =>
        addNotification({ type: 'warning', title, message }),
      info: (message, title) =>
        addNotification({ type: 'info', title, message }),
    }),
    [addNotification]
  );

  const value = useMemo(
    () => ({
      notifications,
      addNotification,
      dismissNotification,
      notify,
    }),
    [notifications, addNotification, dismissNotification, notify]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}
