import axios from 'axios';

export const TOKEN_KEY = 'tasksync.accessToken';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim();
export const WS_URL = import.meta.env.VITE_WS_URL?.trim();

export const api = axios.create({ baseURL: API_BASE_URL, timeout: 15_000, headers: { Accept: 'application/json' } });

api.interceptors.request.use((config) => {
  if (!API_BASE_URL) {
    return Promise.reject(new Error('VITE_API_BASE_URL is missing. Copy .env.example to .env.local and configure the backend URL.'));
  }
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    config.__hadAuth = true;
  }
  return config;
});

api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401 && error.config?.__hadAuth) {
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new CustomEvent('tasksync:unauthorized'));
  }
  return Promise.reject(error);
});

export const dataOf = (response) => response?.data?.data;
