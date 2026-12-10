
import api from './api';

export async function getPendingRegistrations() {
  const response = await api.get('/api/admin/registrations/pending');
  return response.data;
}

export async function approveRegistration(requestId) {
  const response = await api.patch(
    `/api/admin/registrations/${encodeURIComponent(requestId)}/approve`
  );
  return response.data;
}

export async function rejectRegistration(requestId, rejectionReason) {
  const response = await api.patch(
    `/api/admin/registrations/${encodeURIComponent(requestId)}/reject`,
    { rejectionReason }
  );
  return response.data;
}
