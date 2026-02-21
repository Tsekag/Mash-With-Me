import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI } from '../services/api';

// ✅ Updated User interface
interface User {
  id: string;
  username: string;
  email: string;
  role?: 'user' | 'admin';
  selectedGenres?: string[];
  uploads?: any[];
  createdAt?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 🔹 On app mount, check if token exists and fetch profile
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        if (import.meta.env.PROD) {
          // In production, auth is cookie-based: attempt to fetch profile (cookie sent automatically)
          const resp = await authAPI.getProfile();
          const profile = (resp && (resp as any).user) ? (resp as any).user : resp;
          setUser(profile);
        } else {
          const token = localStorage.getItem('auth_token');
          if (token) {
            authAPI.setToken(token);
            const profile = await authAPI.getProfile();
            if (profile && (profile as any).id && (profile as any).email) {
              setUser(profile);
            } else {
              // Invalid profile - clear token
              authAPI.setToken(null);
            }
          }
          // Fallback: if an admin logged in via the admin panel, we may have an adminToken stored
          // and a cached adminUser object in localStorage. Use that so admin routes remain accessible
          // across page refreshes in dev mode.
          else {
            const adminToken = localStorage.getItem('adminToken');
            // If an admin token exists, try to verify it by fetching profile
            // instead of trusting a cached `adminUser` blob in localStorage.
            if (adminToken) {
              try {
                // Set token for verification only, don't persist into auth_token
                authAPI.setToken(adminToken, false);
                const resp = await authAPI.getProfile();
                const profile = (resp && (resp as any).user) ? (resp as any).user : resp;
                if (profile && (profile as any).role === 'admin') {
                  setUser(profile as any);
                } else {
                  // invalid for admin, clear stale adminToken
                  localStorage.removeItem('adminToken');
                  localStorage.removeItem('adminUser');
                }
              } catch (err) {
                console.warn('Admin token invalid, clearing local admin credentials');
                localStorage.removeItem('adminToken');
                localStorage.removeItem('adminUser');
                authAPI.setToken(null, false);
              }
            }
          }
        }
      } catch (error) {
        console.warn('Token invalid or expired, logging out');
        logout();
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  // 🔹 Login
  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const { token, user } = await authAPI.login({ email, password });
      if (!token || !user) return false;

      if (!import.meta.env.PROD) {
        localStorage.setItem('auth_token', token);
        authAPI.setToken(token);
      }
      setUser(user);

      return true;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    }
  };

  // 🔹 Register
  const register = async (username: string, email: string, password: string): Promise<boolean> => {
    try {
      const { token, user } = await authAPI.register({ username, email, password });
      if (!token || !user) return false;

      if (!import.meta.env.PROD) {
        localStorage.setItem('auth_token', token);
        authAPI.setToken(token);
      }
      setUser(user);

      return true;
    } catch (error) {
      console.error('Registration failed:', error);
      return false;
    }
  };

  // 🔹 Logout
  const logout = () => {
    setUser(null);
    // Clear client-side token in dev
    if (!import.meta.env.PROD) {
      localStorage.removeItem('auth_token');
    }
    // Always attempt server-side logout to clear cookie
    // call logout and swallow any error to avoid uncaught promise rejections
    authAPI.logout && authAPI.logout().catch((err: any) => {
      console.warn('Logout request failed:', err);
    });
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    authAPI.setToken(null);
  };

  // 🔹 Refresh profile
  const refreshProfile = async () => {
    try {
      const resp = await authAPI.getProfile();
      const profile = (resp && (resp as any).user) ? (resp as any).user : resp;
      setUser(profile);
    } catch (error) {
      console.error('Profile refresh failed, logging out');
      logout();
    }
  };

  const value = { user, isLoading, login, register, logout, refreshProfile };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
