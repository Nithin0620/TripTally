// ============================================
// Auth Context - User State Management
// Uses HTTP-only cookies for secure token storage
// ============================================

"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/types';
import { authApi } from '@/lib/api';

export interface AuthResult {
  error?: string;
  code?: string;
  hint?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (name: string, email: string, password: string) => Promise<AuthResult>;
  loginWithGoogle: (token: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
  refreshSession: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Check current session from HTTP-only cookie
 */
async function checkSession(): Promise<User | null> {
  try {
    const response = await fetch('/api/auth/session', {
      method: 'GET',
      credentials: 'include', // Important: send cookies
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return data.user || null;
  } catch (error) {
    console.error('Session check failed:', error);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount from HTTP-only cookie
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const sessionUser = await checkSession();
        setUser(sessionUser);
      } catch (error) {
        console.error('Session restore failed:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Refresh session (useful after login/register)
  const refreshSession = async (): Promise<User | null> => {
    try {
      const sessionUser = await checkSession();
      setUser(sessionUser);
      return sessionUser;
    } catch (error) {
      console.error('Session refresh failed:', error);
      return null;
    }
  };

  const login = async (email: string, password: string): Promise<AuthResult> => {
    const response = await authApi.login({ email, password });

    if (response.error) {
      return { error: response.error, code: response.code, hint: response.hint };
    }

    await refreshSession();
    return {};
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<AuthResult> => {
    const response = await authApi.register({ name, email, password });

    if (response.error) {
      return { error: response.error, code: response.code, hint: response.hint };
    }

    // Email/password signups must verify before a session is created.
    if (!response.data?.requiresVerification) {
      await refreshSession();
    }

    return {};
  };

  const loginWithGoogle = async (googleToken: string): Promise<AuthResult> => {
    const response = await authApi.googleLogin(googleToken);

    if (response.error) {
      return { error: response.error, code: response.code, hint: response.hint };
    }

    const sessionUser = await refreshSession();
    if (!sessionUser) {
      return {
        error: 'Signed in with Google, but your session cookie was not saved. Please verify your deployment URL/cookie settings and try again.',
      };
    }

    return {};
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
    // Cookie is cleared by the server
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout, setUser, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
