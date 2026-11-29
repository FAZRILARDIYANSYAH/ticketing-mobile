import { Platform } from 'react-native';

/**
 * Konfigurasi Base API TIXGOO Mobile
 * - Default Android Emulator: http://10.0.2.2:5000/api
 * - Default iOS Simulator / Web: http://localhost:5000/api
 * - Dapat di-override menggunakan environment variable EXPO_PUBLIC_API_URL
 */
const getDefaultApiUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://localhost:5000/api';
};

export const API_BASE_URL = getDefaultApiUrl();

// Base URL root server untuk aset uploads gambar (misal: /uploads/banners/...)
export const SERVER_ROOT_URL = API_BASE_URL.replace('/api', '');

/**
 * Resolver URL gambar agar selalu valid di mobile
 */
export const resolveImageUrl = (
  path: string | null | undefined,
  fallback: string = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80'
): string => {
  if (!path) return fallback;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${SERVER_ROOT_URL}${cleanPath}`;
};

export const APP_CONFIG = {
  appName: 'TIXGOO',
  tagline: 'Your Ticket, Your Moment.',
  version: '1.0.0',
  defaultPageLimit: 10,
  adminFee: 5000, // Biaya Layanan Flat Rp 5.000 per order
};
