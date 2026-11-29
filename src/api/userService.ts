import { apiClient } from './client';
import { ApiResponse, User } from '../types';

export interface UpdateProfilePayload {
  name: string;
  phone?: string;
}

export const userService = {
  /**
   * Mengambil data profil pengguna yang sedang login
   */
  async getProfile(): Promise<User> {
    const response = await apiClient.get<ApiResponse<User>>('/users/profile');
    if (!response.data.data) {
      throw new Error(response.data.message || 'Gagal memuat profil pengguna');
    }
    return response.data.data;
  },

  /**
   * Memperbarui profil pengguna (Nama & Nomor Telepon)
   */
  async updateProfile(payload: UpdateProfilePayload): Promise<User> {
    const response = await apiClient.put<ApiResponse<User>>('/users/profile', payload);
    if (!response.data.data) {
      throw new Error(response.data.message || 'Gagal memperbarui profil pengguna');
    }
    return response.data.data;
  },
};

export default userService;
