import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  apiClient,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  ONBOARDING_STORAGE_KEY,
} from './client';
import { AuthResponse, User } from '../types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
}

export const authService = {
  /**
   * Login pengguna dengan email & password
   */
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/login', {
      email: payload.email.trim(),
      password: payload.password,
    });
    const data = response.data;

    if (!data?.success || !data?.token || !data?.user) {
      throw new Error(data?.message || 'Login gagal, respons server tidak lengkap.');
    }

    // Validasi ketat: Login mobile hanya boleh sebagai 'user'
    if (data.user.role && data.user.role !== 'user') {
      throw new Error(
        'Aplikasi mobile TIXGOO khusus untuk pengguna/penonton konser (User). Akun dengan role Admin atau Petugas silakan akses melalui portal web.'
      );
    }

    await authService.saveSession(data.token, data.user);

    // Pastikan session benar-benar tersimpan dan bisa dibaca kembali dari AsyncStorage
    const persisted = await authService.getSession();
    if (!persisted.token || !persisted.user) {
      throw new Error('Gagal menyimpan sesi login ke penyimpanan perangkat.');
    }

    return data;
  },

  /**
   * Registrasi akun pembeli baru
   */
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/register', {
      name: payload.name.trim(),
      email: payload.email.trim(),
      phone: payload.phone?.trim() || undefined,
      password: payload.password,
    });
    return response.data;
  },

  /**
   * Simpan sesi login ke AsyncStorage
   */
  async saveSession(token: string, user: User): Promise<void> {
    await AsyncStorage.multiSet([
      [TOKEN_STORAGE_KEY, token],
      [USER_STORAGE_KEY, JSON.stringify(user)],
    ]);
  },

  /**
   * Hapus sesi login (Logout)
   */
  async clearSession(): Promise<void> {
    await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY]);
  },

  /**
   * Ambil token dan data user yang tersimpan di storage
   */
  async getSession(): Promise<{ token: string | null; user: User | null }> {
    const [tokenItem, userItem] = await AsyncStorage.multiGet([
      TOKEN_STORAGE_KEY,
      USER_STORAGE_KEY,
    ]);

    const token = tokenItem[1];
    let user: User | null = null;

    if (userItem[1]) {
      try {
        user = JSON.parse(userItem[1]);
      } catch {
        user = null;
      }
    }

    return { token, user };
  },

  /**
   * Cek apakah onboarding sudah pernah diselesaikan
   */
  async getOnboardingDone(): Promise<boolean> {
    try {
      const val = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
      return val === 'true';
    } catch {
      return false;
    }
  },

  /**
   * Tandai onboarding selesai di AsyncStorage
   */
  async setOnboardingDone(): Promise<void> {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
  },
};

export default authService;
