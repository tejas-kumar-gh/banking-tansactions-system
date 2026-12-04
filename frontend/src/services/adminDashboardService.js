import api from './api';

export async function getAdminDashboardSummary() {
  const response = await api.get('/api/admin/dashboard/summary');
  return response.data;
}
