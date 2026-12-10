// Numeric formatting helpers for TPS, millisecond latencies, and integer counts in performance tables.
export function hasNumericValue(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
}

export function formatInteger(value) {
  if (!hasNumericValue(value)) {
    return '—';
  }
  return Math.trunc(Number(value)).toLocaleString();
}

export function formatDecimal(value, digits = 2) {
  if (!hasNumericValue(value)) {
    return '—';
  }
  return Number(value).toFixed(digits);
}

export function formatMs(value, digits = 0) {
  if (!hasNumericValue(value)) {
    return '—';
  }
  if (digits > 0) {
    return `${Number(value).toFixed(digits)} ms`;
  }
  return `${Math.round(Number(value)).toLocaleString()} ms`;
}

export function formatTps(value) {
  if (!hasNumericValue(value)) {
    return '—';
  }
  return `${Number(value).toFixed(2)} TPS`;
}
