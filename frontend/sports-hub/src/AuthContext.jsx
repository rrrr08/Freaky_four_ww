import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, API_ENDPOINTS } from './config/api';

const AuthContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

const readUser = () => {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => (localStorage.getItem('token') ? readUser() : null));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  const updateUser = useCallback((next) => {
    setUser(next);
    localStorage.setItem('user', JSON.stringify(next));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    ['token', 'user', 'email'].forEach((key) => localStorage.removeItem(key));
  }, []);

  const login = useCallback((nextUser, nextToken) => {
    localStorage.setItem('token', nextToken);
    setToken(nextToken);
    updateUser(nextUser);
  }, [updateUser]);

  // Refresh the profile, and sign out if the session is no longer valid.
  useEffect(() => {
    if (!token) { setLoading(false); return; }
    let current = true;
    apiRequest(API_ENDPOINTS.ME)
      .then((me) => current && updateUser(me))
      .catch((error) => current && [401, 404].includes(error.status) && logout())
      .finally(() => current && setLoading(false));
    return () => { current = false; };
  }, [token, updateUser, logout]);

  const isAuthenticated = () => Boolean(token && user);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateUser, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
};
