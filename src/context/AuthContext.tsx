import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiAuth, type AuthUser, getAuthToken } from '../lib/api';

export interface AdminUser extends AuthUser {}

interface AuthContextType {
  user: AdminUser | null;
  loading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  useEffect(() => {
    const checkAuth = async () => {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await apiAuth.me();
        if (res && res.user) {
          setUser(res.user);
          setIsDemoMode(false);
        } else {
          setUser(null);
        }
      } catch (err) {
        if (import.meta.env.DEV) {
          console.warn('Auth token verification failed:', err);
        }
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const signIn = async (email: string, password: string): Promise<{ error: Error | null }> => {
    try {
      const res = await apiAuth.login(email, password);
      if (res && res.user) {
        setUser(res.user);
        return { error: null };
      }
      return { error: new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง') };
    } catch (err: unknown) {
      return { error: err as Error };
    }
  };

  const signOut = async (): Promise<{ error: Error | null }> => {
    try {
      await apiAuth.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      setUser(null);
    }
    return { error: null };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
