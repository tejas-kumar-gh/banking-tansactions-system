import { useContext } from 'react';
import { NotificationContext } from '../context/NotificationContext';

// Convenience hook for triggering toast notifications from NotificationContext.
export function useNotification() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return ctx;
}
