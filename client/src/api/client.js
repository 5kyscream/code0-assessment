import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'jobtrail_token';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    // Notify AuthContext to clear expired sessions on protected routes
    if (status === 401 && !requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event('jobtrail:auth-expired'));
    }

    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
    return {
      message: data.message || fallback,
      fieldErrors: data.errors.reduce((acc, item) => {
        if (item.field) acc[item.field] = item.message;
        return acc;
      }, {}),
    };
  }
  if (data?.message) {
    return { message: data.message, fieldErrors: {} };
  }
  if (error?.code === 'ERR_NETWORK') {
    return {
      message: 'Cannot reach the server right now. If the backend is waking up, please wait a few seconds and try again.',
      fieldErrors: {},
    };
  }
  return { message: fallback, fieldErrors: {} };
}

export default apiClient;
