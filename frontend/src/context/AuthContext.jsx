import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/authApi';
import { TOKEN_KEY } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return undefined;
    let active = true;
    authApi.me().then((current) => { if (active) setUser(current); })
      .catch(() => { if (active) clearSession(); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [clearSession]);

  useEffect(() => {
    const expire = () => clearSession();
    window.addEventListener('tasksync:unauthorized', expire);
    return () => window.removeEventListener('tasksync:unauthorized', expire);
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const result = await authApi.login(credentials);
    localStorage.setItem(TOKEN_KEY, result.accessToken);
    setUser(result.user);
    await queryClient.invalidateQueries();
    return result.user;
  }, [queryClient]);

  const logout = useCallback(() => clearSession(), [clearSession]);
  const value = useMemo(() => ({ user, checking, login, logout, setUser }), [user, checking, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
