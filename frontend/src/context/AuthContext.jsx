import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setAuthToken, setUnauthorizedHandler } from '../services/api';
import { loginUser, registerUser } from '../services/authService';
import { saveStatusToken } from '../services/registrationStatusService';
import { decodeJwt, isTokenExpired } from '../utils/jwt';
import { NotificationContext } from './NotificationContext';

export const AuthContext = createContext(null);

const SESSION_TOKEN_KEY = 'aetherbank_jwt';
const SESSION_PROFILE_KEY = 'aetherbank_profile_cache';

// Extracts user identity, role, and expiry from the JWT and merges cached registration profile fields.
function buildUserFromToken(token, fallbackCustomerId = null) {
  const claims = decodeJwt(token);
  if (!claims) {
    return null;
  }

  let cachedProfile = null;
  try {
    const raw = sessionStorage.getItem(SESSION_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.email === claims.sub) {
        cachedProfile = parsed;
      }
    }
  } catch {
    cachedProfile = null;
  }

  return {
    customerId: claims.customerId ?? fallbackCustomerId ?? null,
    email: claims.sub || '',
    role: (claims.role || 'CUSTOMER').toUpperCase(),
    fullName: cachedProfile?.fullName || null,
    phone: cachedProfile?.phone || null,
    expiresAt: claims.exp ? claims.exp * 1000 : null,
  };
}

// Manages JWT authentication state, sessionStorage persistence, and global 401 session handling.
export function AuthProvider({ children }) {
  const notificationCtx = useContext(NotificationContext);
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const clearSession = useCallback(() => {
    setAuthToken(null);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    setUser(null);
  }, []);

  // Restore a valid, non-expired JWT from sessionStorage on initial page load.
  useEffect(() => {
    try {
      const storedToken = sessionStorage.getItem(SESSION_TOKEN_KEY);
      if (storedToken && !isTokenExpired(storedToken)) {
        const restoredUser = buildUserFromToken(storedToken);
        if (restoredUser) {
          setAuthToken(storedToken);
          setUser(restoredUser);
        } else {
          clearSession();
        }
      } else if (storedToken) {
        clearSession();
      }
    } finally {
      setInitializing(false);
    }
  }, [clearSession]);

  // Register a global handler so Axios 401 responses clear the expired session automatically.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      if (notificationCtx?.notify) {
        notificationCtx.notify.warning(
          'Your session has expired or is unauthorized. Please sign in again.',
          'Session Ended'
        );
      }
    });

    return () => setUnauthorizedHandler(null);
  }, [clearSession, notificationCtx]);

  // Authenticates credentials, validates token expiry, and hydrates session state.
  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password });
    const token = data?.token;

    if (!token || isTokenExpired(token)) {
      throw new Error('Received invalid or expired authentication token from server.');
    }

    const parsedUser = buildUserFromToken(token, data?.customerId);
    if (!parsedUser) {
      throw new Error('Unable to parse authentication token.');
    }

    setAuthToken(token);
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    setUser(parsedUser);

    return parsedUser;
  }, []);

  // Submits a registration request and preserves the returned status token for polling.
  const register = useCallback(async ({ fullName, email, phone, password }) => {
    const registrationResponse = await registerUser({ fullName, email, phone, password });

    if (registrationResponse?.statusToken) {
      saveStatusToken(registrationResponse.statusToken);
    }

    // Cache non-sensitive profile details for display after eventual approval
    try {
      sessionStorage.setItem(
        SESSION_PROFILE_KEY,
        JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
        })
      );
    } catch {
      // Ignore sessionStorage errors
    }

    return registrationResponse;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const isAuthenticated = Boolean(user);
  const isAdmin = user?.role === 'ADMIN';
  const isCustomer = user?.role === 'CUSTOMER';

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
        isAuthenticated,
        isAdmin,
        isCustomer,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
