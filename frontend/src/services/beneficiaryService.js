import api from './api';

// Fetches all saved beneficiaries for the authenticated customer.
export async function getBeneficiaries() {
  const response = await api.get('/api/beneficiaries');
  return response.data;
}

// Registers a new beneficiary account and nickname for the authenticated customer.
export async function addBeneficiary(data) {
  const response = await api.post('/api/beneficiaries', {
    accountNumber: (data?.accountNumber || '').trim(),
    nickname: (data?.nickname || '').trim(),
  });
  return response.data;
}

// Updates a beneficiary status ('ACTIVE' or 'INACTIVE') for the authenticated customer.
export async function updateBeneficiaryStatus(id, status) {
  const response = await api.patch(
    `/api/beneficiaries/${encodeURIComponent(id)}/status`,
    {
      status: String(status || '').trim().toUpperCase(),
    }
  );
  return response.data;
}

// Permanently deletes a saved beneficiary belonging to the authenticated customer.
export async function deleteBeneficiary(id) {
  const response = await api.delete(`/api/beneficiaries/${encodeURIComponent(id)}`);
  return response.data;
}
