import api from './api';

// Queries the backend health endpoint to verify MySQL database connectivity.
export async function checkDatabaseHealth() {
  const response = await api.get('/api/health/db');
  return response.data;
}
