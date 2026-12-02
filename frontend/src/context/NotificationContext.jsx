import { createContext, useCallback, useState } from 'react';

export const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const dismissNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addNotification = useCallback(
    ({ type = 'info', title, message, duration = 5000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setNotifications((prev) => [...prev, { id, type, title, message, duration }]);

      if (duration > 0) {
        setTimeout(() => {
          setNotifications((prev) => prev.filter((item) => item.id !== id));
        }, duration);
      }

      return id;
    },
    []
  );

  const notify = {
    success: (message, title = 'Success') =>
      addNotification({ type: 'success', title, message }),
    error: (message, title = 'Error') =>
      addNotification({ type: 'error', title, message, duration: 6500 }),
    warning: (message, title = 'Warning') =>
      addNotification({ type: 'warning', title, message }),
    info: (message, title = 'Notice') =>
      addNotification({ type: 'info', title, message }),
  };

  return (
    <NotificationContext.Provider
      value={{ notifications, addNotification, dismissNotification, notify }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
