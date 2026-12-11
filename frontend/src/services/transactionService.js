
import api from './api';

// Submits an idempotent deposit request with the required Idempotency-Key header.
export async function deposit({ accountNumber, amount, idempotencyKey }) {
  const response = await api.post(
    '/api/transactions/deposit',
    {
      accountNumber,
      amount: String(amount),
    },
    {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    }
  );
  return response.data;
}

// Submits an idempotent withdrawal request with the required Idempotency-Key header.
export async function withdraw({ accountNumber, amount, idempotencyKey }) {
  const response = await api.post(
    '/api/transactions/withdraw',
    {
      accountNumber,
      amount: String(amount),
    },
    {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    }
  );
  return response.data;
}

// Submits an idempotent fund transfer between two accounts.
export async function transfer({
  fromAccountNumber,
  toAccountNumber,
  amount,
  idempotencyKey,
}) {
  const response = await api.post(
    '/api/transactions/transfer',
    {
      fromAccountNumber,
      toAccountNumber: toAccountNumber.trim(),
      amount: String(amount),
    },
    {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    }
  );
  return response.data;
}

// Submits an idempotent fund transfer to a saved active beneficiary using beneficiaryId.
export async function transferToBeneficiary(data, idempotencyKey) {
  const key = idempotencyKey || data?.idempotencyKey;
  const response = await api.post(
    '/api/transactions/transfer/beneficiary',
    {
      fromAccountNumber: data?.fromAccountNumber,
      beneficiaryId: Number(data?.beneficiaryId),
      amount: String(data?.amount),
    },
    {
      headers: {
        'Idempotency-Key': key,
      },
    }
  );
  return response.data;
}

// Fetches full transaction history for the selected account.
export async function getTransactionHistory(accountNumber) {
  const response = await api.get(
    `/api/transactions/history/${encodeURIComponent(accountNumber)}`
  );
  return response.data;
}

// Fetches paginated transaction history for the selected account.
export async function getPaginatedTransactionHistory(
  accountNumber,
  page = 0,
  size = 10
) {
  const response = await api.get(
    `/api/transactions/history/${encodeURIComponent(accountNumber)}/page`,
    {
      params: { page, size },
    }
  );

  return response.data;
}
