import api from './api';

// Fetches all bank accounts owned by the authenticated customer.
export async function getMyAccounts() {
  const response = await api.get('/api/accounts/my-accounts');
  return response.data;
}

// Opens a new customer bank account with the specified initial balance.
export async function createAccount(initialBalance) {
  const response = await api.post('/api/accounts', {
    initialBalance: Number(initialBalance),
  });
  return response.data;
}

// Admin-only: transitions an account status (ACTIVE, INACTIVE, or BLOCKED) with an audit reason.
export async function updateAccountStatus(accountNumber, { status, reason }) {
  const response = await api.patch(
    `/api/accounts/${encodeURIComponent(accountNumber.trim())}/status`,
    {
      status: status.toUpperCase(),
      reason: reason.trim(),
    }
  );
  return response.data;
}
