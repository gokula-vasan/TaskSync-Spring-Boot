import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import App from './App';
import ErrorBoundary from './components/common/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { WebSocketProvider } from './context/WebSocketContext';
import './styles/index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 20_000, retry: (count, error) => count < 1 && ![401, 403, 404].includes(error?.response?.status), refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><ErrorBoundary><QueryClientProvider client={queryClient}><AuthProvider><ThemeProvider><WebSocketProvider><BrowserRouter><App /></BrowserRouter><Toaster position="bottom-right" toastOptions={{ duration: 4000, className: 'toast-card' }} /></WebSocketProvider></ThemeProvider></AuthProvider></QueryClientProvider></ErrorBoundary></React.StrictMode>,
);
