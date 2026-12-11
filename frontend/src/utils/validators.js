// Client-side form field validators returning an error string or empty string when valid.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  if (!email || !email.trim()) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return 'Please enter a valid email address.';
  }
  return '';
}

export function validatePositiveAmount(value, label = 'Amount') {
  if (value === '' || value === null || value === undefined) {
    return `${label} is required.`;
  }
  const num = Number(value);
  if (Number.isNaN(num)) {
    return `${label} must be a valid number.`;
  }
  if (num <= 0) {
    return `${label} must be greater than zero.`;
  }
  return '';
}

export function validateNonNegativeAmount(value, label = 'Initial balance') {
  if (value === '' || value === null || value === undefined) {
    return `${label} is required.`;
  }
  const num = Number(value);
  if (Number.isNaN(num)) {
    return `${label} must be a valid number.`;
  }
  if (num < 0) {
    return `${label} cannot be negative.`;
  }
  return '';
}

export function validateAccountNumber(value, label = 'Account number') {
  if (!value || !value.trim()) {
    return `${label} is required.`;
  }
  if (value.trim().length > 20) {
    return `${label} cannot exceed 20 characters.`;
  }
  return '';
}

export function validateBeneficiaryNickname(value, label = 'Nickname') {
  if (!value || !value.trim()) {
    return `${label} is required.`;
  }
  if (value.trim().length > 100) {
    return `${label} cannot exceed 100 characters.`;
  }
  return '';
}
