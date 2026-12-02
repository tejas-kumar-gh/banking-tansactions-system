import api from './api';

export async function checkDatabaseHealth() {
  const response = await api.get('/api/health/db');
  return response.data;
}
