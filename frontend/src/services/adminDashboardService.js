import api from './api';

// Fetches aggregated customer, account, and transaction counts for the admin dashboard.
export async function getAdminDashboardSummary() {
  const response = await api.get('/api/admin/dashboard/summary');
  return response.data;
}
