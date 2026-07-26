import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach Authorization Bearer token dynamically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Intercept response errors to format error messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const errorPayload = error.response?.data?.error;
    const message = errorPayload?.message || error.message || 'An unexpected error occurred';
    return Promise.reject({
      message,
      code: errorPayload?.code,
      details: errorPayload?.details,
      status: error.response?.status
    });
  }
);

export default api;
