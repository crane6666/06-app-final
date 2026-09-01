import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import * as api from '../api';
import type { ApiUser } from '../api/types';

const TOKEN_KEY = 'ysu-token';

interface AuthContextValue {
  user: ApiUser | null;
  /** 是否已尝试过恢复登录态（用于避免闪烁） */
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  ready: false,
  login: async () => {},
  register: async () => {},
  logout: () => {},
});

function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // localStorage 不可用（隐私模式等），忽略
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    try {
      if (localStorage.getItem(TOKEN_KEY)) {
        api.fetchMe()
          .then((u) => { if (!cancelled) setUser(u); })
          .catch(() => { if (!cancelled) setToken(null); })
          .finally(() => { if (!cancelled) setReady(true); });
        return;
      }
    } catch {
      // localStorage 不可用
    }
    setReady(true);
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user: u, token } = await api.login(email, password);
    setToken(token);
    setUser(u);
  }, []);

  const register = useCallback(async (email: string, password: string, name?: string) => {
    const { user: u, token } = await api.register(email, password, name);
    setToken(token);
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
