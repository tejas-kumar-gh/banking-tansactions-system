import api from './api';

export async function getMyAccounts() {
  const response = await api.get('/api/accounts/my-accounts');
  return response.data;
}

export async function createAccount(initialBalance) {
  const response = await api.post('/api/accounts', {
    initialBalance: Number(initialBalance),
  });
  return response.data;
}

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
