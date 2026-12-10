// Formats numeric balances as USD currency strings.
export function formatCurrency(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

// Formats ISO timestamps into localized date-time strings.
export function formatDateTime(value) {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

// Generates a unique client-side Idempotency-Key header value per transaction submission.
export function generateIdempotencyKey(prefix = 'txn') {
  const uniquePart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

  // Backend enforces max length of 100 characters
  return `${prefix}-${uniquePart}`.slice(0, 100);
}

// Extracts a user-friendly error message from Axios responses or network failures.
export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) {
    return fallback;
  }

  if (error.response) {
    const { status, data } = error.response;

    if (data && typeof data === 'object' && typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }

    if (typeof data === 'string' && data.trim() && !data.includes('<html')) {
      return data;
    }

    switch (status) {
      case 400:
        return 'Invalid request. Please review your input values.';
      case 401:
        return 'Authentication required or session expired. Please sign in again.';
      case 403:
        return 'You do not have permission to perform this action.';
      case 404:
        return 'Requested resource or account could not be found.';
      case 409:
        return 'This request conflicts with an existing record or duplicate transaction.';
      default:
        if (status >= 500) {
          return 'Server error occurred while processing your request. Please try again shortly.';
        }
        return fallback;
    }
  }

  if (error.request) {
    return 'Unable to reach the banking server. Please verify the backend is running.';
  }

  return error.message || fallback;
}
