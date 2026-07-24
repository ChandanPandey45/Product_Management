'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export interface UserType {
  id: string;
  name: string;
  email: string;
  role: 'CUSTOMER' | 'CORPORATE' | 'ADMIN';
  companyName?: string;
  gstNumber?: string;
  phone?: string;
}

interface AuthContextType {
  user: UserType | null;
  login: (email: string, role?: 'CUSTOMER' | 'CORPORATE' | 'ADMIN') => void;
  googleLogin: () => void;
  logout: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isCorporate: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserType | null>(null);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('tranzita-user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      } else {
        // Default demo logged-in user for effortless navigation
        const defaultUser: UserType = {
          id: 'usr-101',
          name: 'Tranzita Corporate Partner',
          email: 'procurement@tranzita.com',
          role: 'CORPORATE',
          companyName: 'Tranzita Systems Corporate',
          gstNumber: '07AAAAA0000A1Z5',
          phone: '+91 9876543210',
        };
        setUser(defaultUser);
        localStorage.setItem('tranzita-user', JSON.stringify(defaultUser));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const login = (email: string, role: 'CUSTOMER' | 'CORPORATE' | 'ADMIN' = 'CORPORATE') => {
    const newUser: UserType = {
      id: `usr-${Date.now()}`,
      name: email.split('@')[0].toUpperCase(),
      email,
      role,
      companyName: role === 'ADMIN' ? 'Tranzita Systems HQ' : 'Acme Global Corp',
      gstNumber: '07AAAAA0000A1Z5',
      phone: '+91 9876543210',
    };
    setUser(newUser);
    localStorage.setItem('tranzita-user', JSON.stringify(newUser));
  };

  const googleLogin = () => {
    login('google.partner@tranzita.com', 'CORPORATE');
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('tranzita-user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        googleLogin,
        logout,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'ADMIN',
        isCorporate: user?.role === 'CORPORATE' || user?.role === 'ADMIN',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
