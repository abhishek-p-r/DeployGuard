import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('deployguard_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('deployguard_token'));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('deployguard_token')));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('deployguard_token', nextToken);
    localStorage.setItem('deployguard_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('deployguard_token');
    localStorage.removeItem('deployguard_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function verifySession() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const freshUser = await authService.getMe();
        if (active) {
          localStorage.setItem('deployguard_user', JSON.stringify(freshUser));
          setUser(freshUser);
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = useCallback(
    async (credentials) => {
      const result = await authService.login(credentials);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const result = await authService.register(payload);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      if (token) {
        await authService.logout();
      }
    } catch {
      // Client clears JWT regardless of server reachability
    } finally {
      clearSession();
    }
  }, [token, clearSession]);

  const updateUser = useCallback((nextUser) => {
    localStorage.setItem('deployguard_user', JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    isAdmin: user?.role === 'Admin',
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
