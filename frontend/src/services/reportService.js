import api from './api';

export async function getTopAccounts() {
  const response = await api.get('/api/admin/reports/top-accounts');
  return response.data;
}

export async function getFailedTransactionsByReason() {
  const response = await api.get('/api/admin/reports/failed-transactions');
  return response.data;
}

export async function getDailyTransactionAmounts() {
  const response = await api.get('/api/admin/reports/daily-transactions');
  return response.data;
}

export async function getHighActivityAccounts(threshold) {
  const response = await api.get('/api/admin/reports/high-activity', {
    params: { threshold: Number(threshold) },
  });
  return response.data;
}

export async function searchReportCustomers(keyword) {
  const response = await api.get('/api/admin/reports/customers/search', {
    params: { keyword: keyword.trim() },
  });
  return response.data;
}

export async function getCustomerTransactionHistoryReport(customerId, page = 0, size = 20) {
  const response = await api.get(
    `/api/admin/reports/customer/${encodeURIComponent(customerId)}/transactions`,
    {
      params: { page, size },
    }
  );
  return response.data;
}
