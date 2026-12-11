import axios from 'axios';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';

    // Avoid firing global 401 handler on auth-check or login/register attempts
    const isAuthEndpoint =
      url.includes('/auth/me') || url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }

    const message =
      error.response?.data?.message || error.message || 'Something went wrong. Please try again.';
    const fieldErrors = error.response?.data?.errors || null;

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.fieldErrors = fieldErrors;

    return Promise.reject(normalizedError);
  }
);
