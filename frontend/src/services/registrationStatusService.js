import api from './api';

const STATUS_TOKEN_STORAGE_KEY = 'aetherbank_registration_status_token';

export async function checkRegistrationStatus(statusToken) {
  const response = await api.post('/api/auth/registration/status', {
    statusToken: statusToken.trim(),
  });

  return response.data;
}

export function saveStatusToken(statusToken) {
  if (!statusToken || typeof statusToken !== 'string') return;
  const trimmed = statusToken.trim();
  if (!trimmed) return;

  try {
    localStorage.setItem(STATUS_TOKEN_STORAGE_KEY, trimmed);
  } catch {
    // Ignore localStorage quota or availability errors
  }
}

export function getSavedStatusToken() {
  try {
    return localStorage.getItem(STATUS_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function clearSavedStatusToken() {
  try {
    localStorage.removeItem(STATUS_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore localStorage errors
  }
}
