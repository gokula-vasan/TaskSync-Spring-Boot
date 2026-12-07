import axios from 'axios';

export const TOKEN_KEY = 'tasksync.accessToken';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws';

export const api = axios.create({ baseURL: API_BASE_URL, timeout: 15_000, headers: { Accept: 'application/json' } });

api.interceptors.request.use((config) => {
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
