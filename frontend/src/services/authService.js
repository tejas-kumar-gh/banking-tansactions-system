import api from './api';

// Authenticates email/password credentials and returns the signed JWT payload.
export async function loginUser({ email, password }) {
  const response = await api.post('/api/auth/login', {
    email: email.trim(),
    password,
  });
  return response.data;
}

// Submits a new customer registration request into the admin approval queue.
export async function registerUser({ fullName, email, phone, password }) {
  const response = await api.post('/api/auth/register', {
    fullName: fullName.trim(),
    email: email.trim(),
    phone: phone.trim(),
    password,
  });
  return response.data;
}
