import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, loginUser, logoutUser, registerUser, setAuthToken } from '../api/api';

const AuthContext = createContext(null);

const STORAGE_KEY = 'melodyAuthUser';

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [checking, setChecking] = useState(true);

  const persistUser = useCallback((nextUser, token) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
      sessionStorage.setItem('melodyLoggedIn', 'true');
      if (token) setAuthToken(token);
    } else {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem('melodyLoggedIn');
      setAuthToken(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((data) => {
        if (active && data?.user) {
          persistUser(data.user);
        }
      })
      .catch((err) => {
        if (active && err.status === 401) {
          persistUser(null);
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [persistUser]);

  const login = useCallback(async ({ identifier, password }) => {
    const payload = identifier.includes('@')
      ? { email: identifier, password }
      : { username: identifier, email: identifier, password };
    const data = await loginUser(payload);
    persistUser(data.user, data.token);
    return data.user;
  }, [persistUser]);

  const register = useCallback(async ({ username, email, password, role }) => {
    const data = await registerUser({ username, email, password, role });
    persistUser(data.user, data.token);
    return data.user;
  }, [persistUser]);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Clear local session even if backend is unreachable
    }
    persistUser(null);
  }, [persistUser]);

  return (
    <AuthContext.Provider value={{ user, checking, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
