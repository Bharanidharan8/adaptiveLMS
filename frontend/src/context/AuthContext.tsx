'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { ApiError, api, setUnauthorizedHandler } from '@/lib/api';
import {
  ROLE_DEFINITIONS,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '@/lib/constants';
import type { LoginPayload, RegisterPayload, User, UserRole } from '@/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  backendOffline: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: (redirect?: boolean) => void;
  refreshUser: () => Promise<User | null>;
  hasRole: (...roles: UserRole[]) => boolean;
  getHomeRoute: (role?: UserRole) => string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function saveSession(token: string, user: User): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage errors
  }
}

function clearSession(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function readStoredUser(): User | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [backendOffline, setBackendOffline] = useState(false);

  const logout = useCallback(
    (redirect = true) => {
      clearSession();
      setToken(null);
      setUser(null);
      if (redirect) {
        router.push('/login');
      }
    },
    [router]
  );

  // Wire global 401 handler from API client
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      setToken(null);
      setUser(null);
      router.replace('/login?expired=1');
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [router]);

  // Restore session and validate against /auth/me
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const storedToken = readStoredToken();
      const storedUser = readStoredUser();

      if (!storedToken) {
        if (active) setIsLoading(false);
        return;
      }

      if (active) {
        setToken(storedToken);
        if (storedUser) setUser(storedUser);
      }

      try {
        const freshUser = await api.auth.me();
        if (!active) return;
        setUser(freshUser);
        setBackendOffline(false);
        saveSession(storedToken, freshUser);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.code === 'UNAUTHORIZED') {
          clearSession();
          setToken(null);
          setUser(null);
        } else if (err instanceof ApiError && err.code === 'NETWORK') {
          // Keep cached profile so user sees clear offline banner rather than instant loop
          setBackendOffline(true);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    const res = await api.auth.login(payload);
    saveSession(res.access_token, res.user);
    setToken(res.access_token);
    setUser(res.user);
    setBackendOffline(false);
    return res.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    const res = await api.auth.register(payload);
    saveSession(res.access_token, res.user);
    setToken(res.access_token);
    setUser(res.user);
    setBackendOffline(false);
    return res.user;
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const freshUser = await api.auth.me();
      setUser(freshUser);
      setBackendOffline(false);
      const currentToken = readStoredToken();
      if (currentToken) {
        saveSession(currentToken, freshUser);
      }
      return freshUser;
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NETWORK') {
        setBackendOffline(true);
      }
      return null;
    }
  }, []);

  const hasRole = useCallback(
    (...roles: UserRole[]) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  const getHomeRoute = useCallback(
    (role?: UserRole) => {
      const target = role ?? user?.role;
      if (!target) return '/login';
      return ROLE_DEFINITIONS[target]?.homeRoute ?? '/dashboard/student';
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(token && user),
      backendOffline,
      login,
      register,
      logout,
      refreshUser,
      hasRole,
      getHomeRoute,
    }),
    [user, token, isLoading, backendOffline, login, register, logout, refreshUser, hasRole, getHomeRoute]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
