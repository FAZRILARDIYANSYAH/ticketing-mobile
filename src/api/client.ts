import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../constants/config';

export const TOKEN_STORAGE_KEY = '@tixgoo_auth_token';
export const USER_STORAGE_KEY = '@tixgoo_auth_user';
export const ONBOARDING_STORAGE_KEY = '@tixgoo_onboarding_done';

type SessionExpiredListener = () => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

export const onSessionExpired = (listener: SessionExpiredListener): (() => void) => {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
};

const notifySessionExpired = () => {
  sessionExpiredListeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.warn('[ApiClient] Listener error:', err);
    }
  });
};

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
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    let message =
      error.response?.data?.message ||
      error.message ||
      'Terjadi kesalahan saat menghubungi server.';

    if (error.code === 'ECONNABORTED') {
      message = `Koneksi timeout ke server (${API_BASE_URL}). Pastikan backend berjalan dan terhubung ke jaringan Wi-Fi yang sama.`;
    } else if (!error.response) {
      message = `Tidak dapat terhubung ke server (${API_BASE_URL}). Pastikan backend aktif, port 5000 terbuka, dan HP berada di jaringan Wi-Fi yang sama dengan laptop.`;
    }

    if (status === 401 && !isAuthEndpoint) {
      // Token tidak valid atau sesi kedaluwarsa pada endpoint terproteksi
      console.warn('[ApiClient] Sesi tidak valid / expired (401).');
      try {
        await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY]);
      } catch (storageErr) {
        console.warn('[ApiClient] Gagal membersihkan storage:', storageErr);
      }
      notifySessionExpired();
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
