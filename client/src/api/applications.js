import apiClient from './client';

export const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

export async function fetchApplications({ status = 'All', search = '', sort = 'newest' } = {}) {
  const params = {};
  if (status && status !== 'All') params.status = status;
  if (search.trim()) params.search = search.trim();
  if (sort) params.sort = sort;

  const { data } = await apiClient.get('/applications', { params });
  return data;
}

export async function fetchApplicationStats() {
  const { data } = await apiClient.get('/applications/stats');
  return data;
}

export async function createApplication(payload) {
  const { data } = await apiClient.post('/applications', payload);
  return data.application;
}

export async function updateApplication(id, payload) {
  const { data } = await apiClient.patch(`/applications/${id}`, payload);
  return data.application;
}

export async function deleteApplication(id) {
  const { data } = await apiClient.delete(`/applications/${id}`);
  return data;
}
