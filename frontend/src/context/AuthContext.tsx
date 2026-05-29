import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  assigned_region?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (userData: any) => Promise<void>;
  hasRole: (allowedRoles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Restore session on mount
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('cargolink_token');
      const storedUser = localStorage.getItem('cargolink_user');
      
      if (token && storedUser) {
        try {
          setUser(JSON.parse(storedUser));
          
          // Verify with server in background to keep data fresh
          const res = await api.auth.getProfile();
          if (res && res.user) {
            setUser(res.user);
            localStorage.setItem('cargolink_user', JSON.stringify(res.user));
          }
        } catch (err) {
          console.error('Session restoration failed, logging out:', err);
          logout();
        }
      }
      setLoading(false);
    };

    fetchUser();
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.auth.login({ email, password });
      localStorage.setItem('cargolink_token', res.token);
      localStorage.setItem('cargolink_user', JSON.stringify(res.user));
      setUser(res.user);
    } catch (error) {
      setLoading(false);
      throw error;
    }
    setLoading(false);
  };

  const logout = () => {
    localStorage.removeItem('cargolink_token');
    localStorage.removeItem('cargolink_user');
    setUser(null);
  };

  const register = async (userData: any) => {
    await api.auth.register(userData);
  };

  const hasRole = (allowedRoles: string[]) => {
    if (!user) return false;
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
