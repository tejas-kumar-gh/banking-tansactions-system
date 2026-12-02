import api from './api';

export async function loginUser({ email, password }) {
  const response = await api.post('/api/auth/login', {
    email: email.trim(),
    password,
  });
  return response.data;
}

export async function registerUser({ fullName, email, phone, password }) {
  const response = await api.post('/api/auth/register', {
    fullName: fullName.trim(),
    email: email.trim(),
    phone: phone.trim(),
    password,
  });
  return response.data;
}
