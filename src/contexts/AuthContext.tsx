import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService, LoginPayload, RegisterPayload } from '../api/authService';
import { onSessionExpired } from '../api/client';
import { userService } from '../api/userService';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
  login: (credentials: LoginPayload) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(false);
  // isLoading HANYA untuk bootstrap awal aplikasi (cegah Stack unmount saat proses login/register)
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onSessionExpired(() => {
      setToken(null);
      setUser(null);
    });
    return unsubscribe;
  }, []);

  // Inisialisasi status onboarding & sesi login saat aplikasi dibuka
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const [onboardingDone, session] = await Promise.all([
          authService.getOnboardingDone(),
          authService.getSession(),
        ]);

        if (!isMounted) return;
        setHasCompletedOnboarding(onboardingDone);

        if (session.token && session.user) {
          // Validasi jika akun tersimpan bukan role 'user'
          if (session.user.role && session.user.role !== 'user') {
            await authService.clearSession();
            if (isMounted) {
              setToken(null);
              setUser(null);
            }
            return;
          }

          setToken(session.token);
          setUser(session.user);

          // Validasi token & refresh profil terhadap backend
          try {
            const freshProfile = await userService.getProfile();
            if (!isMounted) return;

            if (freshProfile.role && freshProfile.role !== 'user') {
              await authService.clearSession();
              setToken(null);
              setUser(null);
              return;
            }
            setUser(freshProfile);
            await authService.saveSession(session.token, freshProfile);
          } catch (profileErr: any) {
            const status = profileErr?.status;
            // Jika token tidak valid/expired (401/403), bersihkan state agar user diminta login ulang
            if (status === 401 || status === 403) {
              await authService.clearSession();
              if (isMounted) {
                setToken(null);
                setUser(null);
              }
            }
            // Jika offline / network error (!status), pertahankan sesi lokal agar tidak tiba-tiba ter-logout
          }
        }
      } catch (err) {
        console.warn('[AuthContext] Gagal memulihkan sesi atau onboarding:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const completeOnboarding = useCallback(async (): Promise<void> => {
    try {
      await authService.setOnboardingDone();
    } catch (err) {
      console.warn('[AuthContext] Gagal menyimpan status onboarding:', err);
    } finally {
      setHasCompletedOnboarding(true);
    }
  }, []);

  const login = useCallback(async (credentials: LoginPayload): Promise<void> => {
    // Jangan ubah AuthContext.isLoading agar RootNavigator tidak meng-unmount LoginScreen saat request berlangsung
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
      // Jika user berhasil login, pastikan onboarding juga dianggap selesai agar tidak pernah terpental ke onboarding
      setHasCompletedOnboarding((prev) => {
        if (!prev) {
          authService.setOnboardingDone().catch(() => {});
        }
        return true;
      });
    } else {
      throw new Error(result.message || 'Login gagal, periksa email dan password.');
    }
  }, []);

  const register = useCallback(
    async (data: RegisterPayload): Promise<void> => {
      const result = await authService.register(data);
      if (!result.success) {
        throw new Error(result.message || 'Registrasi gagal.');
      }
      await login({ email: data.email, password: data.password });
    },
    [login]
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.clearSession();
    } finally {
      setToken(null);
      setUser(null);
    }
  }, []);

  const refreshProfile = useCallback(async (): Promise<void> => {
    if (!token) return;
    try {
      const updatedUser = await userService.getProfile();
      setUser(updatedUser);
      await authService.saveSession(token, updatedUser);
    } catch (err) {
      console.warn('[AuthContext] Gagal refresh profil:', err);
    }
  }, [token]);

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!token && !!user,
    hasCompletedOnboarding,
    completeOnboarding,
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
