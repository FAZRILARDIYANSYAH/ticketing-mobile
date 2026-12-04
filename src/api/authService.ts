import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from './client';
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
    const response = await apiClient.post<AuthResponse>('/auth/login', payload);
    const data = response.data;

    if (data.success && data.token && data.user) {
      // Validasi ketat: Login mobile hanya boleh sebagai 'user'
      if (data.user.role && data.user.role !== 'user') {
        throw new Error(
          'Aplikasi mobile TIXGOO khusus untuk pengguna/penonton konser (User). Akun dengan role Admin atau Petugas silakan akses melalui portal web.'
        );
      }
      await authService.saveSession(data.token, data.user);
    }
    return data;
  },

  /**
   * Registrasi akun pembeli baru
   */
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/register', payload);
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
};

export default authService;
