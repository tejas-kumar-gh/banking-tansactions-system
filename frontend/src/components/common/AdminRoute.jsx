import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

// Route guard restricting access to authenticated users with the ADMIN role.
export default function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, initializing } = useAuth();

  if (initializing) {
    return <LoadingSpinner fullScreen label="Checking administrator privileges..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
