import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService, LoginPayload, RegisterPayload } from '../api/authService';
import { userService } from '../api/userService';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginPayload) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Inisialisasi membaca sesi login saat aplikasi dibuka
  useEffect(() => {
    const initAuth = async () => {
      try {
        const session = await authService.getSession();
        if (session.token && session.user) {
          // Validasi jika akun tersimpan bukan role 'user'
          if (session.user.role && session.user.role !== 'user') {
            await authService.clearSession();
            setToken(null);
            setUser(null);
            return;
          }
          setToken(session.token);
          setUser(session.user);
          // Refresh data profil terbaru di latar belakang
          try {
            const freshProfile = await userService.getProfile();
            if (freshProfile.role && freshProfile.role !== 'user') {
              await authService.clearSession();
              setToken(null);
              setUser(null);
              return;
            }
            setUser(freshProfile);
            await authService.saveSession(session.token, freshProfile);
          } catch {
            // Gunakan sesi lokal jika offline
          }
        }
      } catch (err) {
        console.warn('[AuthContext] Gagal memulihkan sesi login:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials: LoginPayload): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await authService.login(credentials);
      if (result.token && result.user) {
        if (result.user.role && result.user.role !== 'user') {
          await authService.clearSession();
          throw new Error(
            'Aplikasi mobile TIXGOO khusus untuk pengguna/penonton konser (User). Akun dengan role Admin atau Petugas silakan akses melalui portal web.'
          );
        }
        setToken(result.token);
        setUser(result.user);
      } else {
        throw new Error(result.message || 'Login gagal, periksa email dan password.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterPayload): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await authService.register(data);
      if (!result.success) {
        throw new Error(result.message || 'Registrasi gagal.');
      }
      // Otomatis login setelah registrasi berhasil
      await login({ email: data.email, password: data.password });
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await authService.clearSession();
    } finally {
      setToken(null);
      setUser(null);
    }
  };

  const refreshProfile = async (): Promise<void> => {
    if (!token) return;
    try {
      const updatedUser = await userService.getProfile();
      setUser(updatedUser);
      await authService.saveSession(token, updatedUser);
    } catch (err) {
      console.warn('[AuthContext] Gagal refresh profil:', err);
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!token && !!user,
    login,
    register,
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
