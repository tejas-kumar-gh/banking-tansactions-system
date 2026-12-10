import api from './api';
import {
  getCustomerTransactionHistoryReport,
  searchReportCustomers,
} from './reportService';

/**
 * Groups flat AdminCustomerAccountDTO rows returned by
 * GET /api/admin/customers and GET /api/admin/customers/{customerId}
 * into one object per customer with an `accounts` array.
 */
export function groupCustomerAccounts(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return [];
  }

  const customerMap = new Map();

  rows.forEach((row) => {
    if (!row || row.customerId === null || row.customerId === undefined) {
      return;
    }

    const key = String(row.customerId);
    let customer = customerMap.get(key);

    if (!customer) {
      customer = {
        customerId: row.customerId,
        fullName: row.fullName || '',
        email: row.email || '',
        phone: row.phone || '',
        registrationDate: row.registrationDate ?? row.customerCreatedAt ?? null,
        accounts: [],
        totalBalance: 0,
        _accountNumbers: new Set(),
      };
      customerMap.set(key, customer);
    }

    if (row.accountNumber && !customer._accountNumbers.has(row.accountNumber)) {
      customer._accountNumbers.add(row.accountNumber);
      const numericBalance =
        row.balance !== null && row.balance !== undefined && !Number.isNaN(Number(row.balance))
          ? Number(row.balance)
          : null;

      customer.accounts.push({
        accountNumber: row.accountNumber,
        balance: numericBalance,
        accountStatus: row.accountStatus || null,
        createdAt: row.accountCreatedAt ?? row.createdAt ?? null,
      });

      if (numericBalance !== null) {
        customer.totalBalance += numericBalance;
      }
    }
  });

  return Array.from(customerMap.values()).map(({ _accountNumbers, ...customer }) => customer);
}

// Fetches all customers with their nested accounts for the admin customer directory.
export async function getAllAdminCustomers() {
  const response = await api.get('/api/admin/customers');
  return groupCustomerAccounts(response.data);
}

// Fetches a single customer profile and account list by customerId.
export async function getAdminCustomerById(customerId) {
  const response = await api.get(
    `/api/admin/customers/${encodeURIComponent(String(customerId).trim())}`
  );
  const grouped = groupCustomerAccounts(response.data);
  if (grouped.length === 0) {
    throw new Error('Customer not found.');
  }
  return grouped[0];
}

// Searches customers by name or email keyword via the admin reports endpoint.
export async function searchAdminCustomers(keyword) {
  return searchReportCustomers(keyword);
}

// Fetches paginated transaction history for a specific customer in the admin view.
export async function getAdminCustomerTransactions(customerId, page = 0, size = 20) {
  return getCustomerTransactionHistoryReport(customerId, page, size);
}
