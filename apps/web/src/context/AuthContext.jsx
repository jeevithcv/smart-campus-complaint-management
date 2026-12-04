import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, json } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('smart-campus-token')));

  useEffect(() => {
    if (!localStorage.getItem('smart-campus-token')) return;
    api('/auth/me')
      .then(({ user: current }) => setUser(current))
      .catch(() => localStorage.removeItem('smart-campus-token'))
      .finally(() => setLoading(false));
  }, []);

  const acceptSession = useCallback(({ token, user: current }) => {
    localStorage.setItem('smart-campus-token', token);
    setUser(current);
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await api('/auth/login', json('POST', { email, password }));
    acceptSession(result);
    return result.user;
  }, [acceptSession]);

  const register = useCallback(async (details) => {
    const result = await api('/auth/register', json('POST', details));
    acceptSession(result);
    return result.user;
  }, [acceptSession]);

  const updateProfile = useCallback(async (name) => {
    const result = await api('/auth/profile', json('PATCH', { name }));
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('smart-campus-token');
    setUser(null);
  }, []);

  const forgotPassword = useCallback(async (email) => {
    return api('/auth/forgot-password', json('POST', { email }));
  }, []);

  const resetPassword = useCallback(async (token, password) => {
    return api('/auth/reset-password', json('POST', { token, password }));
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, updateProfile, logout, forgotPassword, resetPassword }), [user, loading, login, register, updateProfile, logout, forgotPassword, resetPassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
