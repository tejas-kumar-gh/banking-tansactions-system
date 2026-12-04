
import api from './api';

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

export async function getTransactionHistory(accountNumber) {
  const response = await api.get(
    `/api/transactions/history/${encodeURIComponent(accountNumber)}`
  );
  return response.data;
}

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
