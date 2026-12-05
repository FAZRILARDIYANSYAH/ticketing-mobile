import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Ekstrak IP LAN laptop dari hostUri Expo Go / Metro Bundler (misal "192.168.1.2:8081" -> "192.168.1.2").
 * Sangat penting untuk device fisik agar tidak mengarah ke localhost HP sendiri.
 */
const getExpoHostIp = (): string | null => {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost ||
    '';

  if (!hostUri || typeof hostUri !== 'string') return null;

  const host = hostUri.split(':')[0]?.trim();
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return null;
  }
  return host;
};

const isLocalhostUrl = (url: string): boolean => {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url.trim());
};

/**
 * Konfigurasi Base API TIXGOO Mobile
 * Prioritas pada perangkat fisik:
 * 1. EXPO_PUBLIC_API_URL (jika bukan localhost/127.0.0.1)
 * 2. Host IP otomatis dari Metro/Expo Go (http://<LAN_IP>:5000/api)
 * 3. Fallback emulator/simulator (10.0.2.2 untuk Android emulator, localhost untuk iOS simulator/web)
 */
const getDefaultApiUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '');
  const expoHostIp = getExpoHostIp();

  if (Platform.OS === 'web') {
    return envUrl || 'http://localhost:5000/api';
  }

  if (envUrl && !isLocalhostUrl(envUrl)) {
    return envUrl;
  }

  // Jika env masih localhost atau kosong, dan aplikasi jalan lewat Expo Go / LAN, pakai IP laptop
  if (expoHostIp) {
    return `http://${expoHostIp}:5000/api`;
  }

  if (envUrl) {
    return envUrl;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api';
  }

  return 'http://localhost:5000/api';
};

export const API_BASE_URL = getDefaultApiUrl();

// Base URL root server untuk aset uploads gambar (misal: /uploads/banners/...)
export const SERVER_ROOT_URL = API_BASE_URL.replace(/\/api\/?$/, '');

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
