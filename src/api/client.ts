import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../constants/config';

export const TOKEN_STORAGE_KEY = '@tixgoo_auth_token';
export const USER_STORAGE_KEY = '@tixgoo_auth_user';

/**
 * Centralized Axios Instance
 */
// eslint-disable-next-line import/no-named-as-default-member
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/**
 * Request Interceptor: Otomatis inject Authorization Bearer Token dari AsyncStorage
 */
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn('[ApiClient] Gagal membaca token dari AsyncStorage:', err);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor: Format error message terstandarisasi & penanganan token kedaluwarsa
 */
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError<any>) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      error.message ||
      'Terjadi kesalahan saat menghubungi server.';

    if (status === 401) {
      // Token tidak valid atau sesi kedaluwarsa
      console.warn('[ApiClient] Sesi tidak valid (401).');
      try {
        await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY]);
      } catch (storageErr) {
        console.warn('[ApiClient] Gagal membersihkan storage:', storageErr);
      }
    }

    // Lampirkan pesan ramah pengguna ke error object
    const enhancedError = new Error(message);
    (enhancedError as any).status = status;
    (enhancedError as any).data = error.response?.data;
    (enhancedError as any).originalError = error;

    return Promise.reject(enhancedError);
  }
);

export default apiClient;
