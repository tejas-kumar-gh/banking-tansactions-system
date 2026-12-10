import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

// Convenience hook for accessing AuthContext while enforcing provider boundaries.
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
