
import api from './api';

// Fetches all customer registration requests awaiting admin approval.
export async function getPendingRegistrations() {
  const response = await api.get('/api/admin/registrations/pending');
  return response.data;
}

// Approves a pending registration request by ID, enabling customer login.
export async function approveRegistration(requestId) {
  const response = await api.patch(
    `/api/admin/registrations/${encodeURIComponent(requestId)}/approve`
  );
  return response.data;
}

// Rejects a pending registration request with a mandatory reason message.
export async function rejectRegistration(requestId, rejectionReason) {
  const response = await api.patch(
    `/api/admin/registrations/${encodeURIComponent(requestId)}/reject`,
    { rejectionReason }
  );
  return response.data;
}
