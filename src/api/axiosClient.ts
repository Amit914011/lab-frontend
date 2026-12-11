import axios from 'axios';

export const TOKEN_KEY = 'lab_token';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// The ONE axios instance of the whole app. Every service file uses this.
const api = axios.create({ baseURL: API_URL, timeout: 30000 });

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    let message: string = error.response?.data?.message || error.message || 'Something went wrong';

    // errors on blob downloads arrive as a Blob, read the JSON message out of it
    if (error.response?.data instanceof Blob) {
      try {
        message = JSON.parse(await error.response.data.text()).message || message;
      } catch {
        /* keep default message */
      }
    }
    if (!error.response) message = 'Cannot reach the server. Check your internet connection.';

    if (error.response?.status === 401 && typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(new Error(message));
  }
);

export default api;
