import api from './api';

// Fetches the top 10 accounts ranked by transaction count and total volume.
export async function getTopAccounts() {
  const response = await api.get('/api/admin/reports/top-accounts');
  return response.data;
}

// Fetches failed transaction counts grouped by failure reason and error category.
export async function getFailedTransactionsByReason() {
  const response = await api.get('/api/admin/reports/failed-transactions');
  return response.data;
}

// Fetches daily deposit, withdrawal, and transfer totals.
export async function getDailyTransactionAmounts() {
  const response = await api.get('/api/admin/reports/daily-transactions');
  return response.data;
}

// Fetches accounts exceeding the specified transaction count threshold.
export async function getHighActivityAccounts(threshold) {
  const response = await api.get('/api/admin/reports/high-activity', {
    params: { threshold: Number(threshold) },
  });
  return response.data;
}

// Searches customers by name or email keyword for report filtering.
export async function searchReportCustomers(keyword) {
  const response = await api.get('/api/admin/reports/customers/search', {
    params: { keyword: keyword.trim() },
  });
  return response.data;
}

// Fetches paginated transaction history (including failures) for a selected customer.
export async function getCustomerTransactionHistoryReport(customerId, page = 0, size = 20) {
  const response = await api.get(
    `/api/admin/reports/customer/${encodeURIComponent(customerId)}/transactions`,
    {
      params: { page, size },
    }
  );
  return response.data;
}
