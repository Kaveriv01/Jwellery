import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const stored = localStorage.getItem('tarini_user');
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (parsed?.isDemo) {
      localStorage.removeItem('tarini_user');
      sessionStorage.removeItem('accessToken');
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [initialAuth] = useState(() => {
    const cachedUser = readStoredUser();
    const hasToken =
      typeof window !== 'undefined' && Boolean(sessionStorage.getItem('accessToken'));
    return {
      user: cachedUser,
      hasSessionHint: Boolean(cachedUser || hasToken),
      hasToken,
    };
  });

  const [user, setUser] = useState(initialAuth.user);
  // Only block rendering when a cached user exists without an in-tab accessToken (e.g. cookie-based new tab)
  const [loading, setLoading] = useState(() => Boolean(initialAuth.user && !initialAuth.hasToken));
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => Boolean(initialAuth.user && initialAuth.hasToken)
  );

  /** Verify current session with the backend API */
  const fetchUser = useCallback(async () => {
    try {
      const { data } = await authService.getMe();
      if (data?.user) {
        setUser(data.user);
        setIsAuthenticated(true);
        localStorage.setItem('tarini_user', JSON.stringify(data.user));
      } else {
        setUser(null);
        setIsAuthenticated(false);
        localStorage.removeItem('tarini_user');
      }
    } catch {
      setUser(null);
      setIsAuthenticated(false);
      localStorage.removeItem('tarini_user');
      sessionStorage.removeItem('accessToken');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialAuth.hasSessionHint) {
      fetchUser();
    }
  }, [fetchUser, initialAuth.hasSessionHint]);

  const login = useCallback(async (credentials) => {
    const { data } = await authService.login(credentials);
    setUser(data.user);
    setIsAuthenticated(true);
    setLoading(false);
    if (data.accessToken) {
      sessionStorage.setItem('accessToken', data.accessToken);
    }
    localStorage.setItem('tarini_user', JSON.stringify(data.user));
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local state even if API fails
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      sessionStorage.removeItem('accessToken');
      localStorage.removeItem('tarini_user');
    }
  }, []);

  const updateUser = useCallback((updatedData) => {
    setUser((prev) => {
      const updated = { ...prev, ...updatedData };
      localStorage.setItem('tarini_user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const register = useCallback(async (formData) => {
    const res = await authService.register(formData);
    const registeredUser = res.data?.user;
    if (registeredUser) {
      setUser(registeredUser);
      setIsAuthenticated(true);
      localStorage.setItem('tarini_user', JSON.stringify(registeredUser));
      if (res.data?.accessToken) {
        sessionStorage.setItem('accessToken', res.data.accessToken);
      }
    }
    return res.data;
  }, []);

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{ user, loading, isAuthenticated, isAdmin, login, register, logout, fetchUser, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
