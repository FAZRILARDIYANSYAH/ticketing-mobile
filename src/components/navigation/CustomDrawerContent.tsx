import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  User,
  Ticket,
  Receipt,
  HelpCircle,
  Info,
  Settings,
  LogOut,
  LogIn,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react-native';
import { COLORS, SPACING, RADIUS, FONT_SIZE } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';

export const CustomDrawerContent: React.FC = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Konfirmasi Keluar',
      'Apakah Anda yakin ingin keluar dari akun TIXGOO?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(drawer)/(tabs)' as any);
          },
        },
      ]
    );
  };

  const navItems = [
    {
      label: 'Profil Pengguna',
      icon: <User size={20} color={COLORS.primary} />,
      route: '/(drawer)/(tabs)/profile',
      requireAuth: false,
    },
    {
      label: 'Dompet Tiket Saya',
      icon: <Ticket size={20} color={COLORS.primary} />,
      route: '/(drawer)/(tabs)/tickets',
      requireAuth: false,
    },
    {
      label: 'Riwayat Transaksi',
      icon: <Receipt size={20} color={COLORS.primary} />,
      route: '/(drawer)/(tabs)/transactions',
      requireAuth: false,
    },
    {
      label: 'Pusat Bantuan',
      icon: <HelpCircle size={20} color={COLORS.textMuted} />,
      onPress: () => {
        Alert.alert(
          'Pusat Bantuan TIXGOO',
          'Layanan Customer Support TIXGOO aktif 24/7 melalui email support@tixgoo.com atau WhatsApp resmi.'
        );
      },
    },
    {
      label: 'Tentang TIXGOO',
      icon: <Info size={20} color={COLORS.textMuted} />,
      onPress: () => {
        Alert.alert(
          'Tentang TIXGOO',
          'TIXGOO adalah platform ticketing konser & festival resmi modern. Your Ticket, Your Moment.'
        );
      },
    },
    {
      label: 'Pengaturan Aplikasi',
      icon: <Settings size={20} color={COLORS.textMuted} />,
      onPress: () => {
        Alert.alert('Pengaturan', 'Fitur pengaturan aplikasi versi 1.0.0.');
      },
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Drawer User Header Card */}
      <View style={styles.header}>
        {isAuthenticated && user ? (
          <View style={styles.userInfoRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user.name ? user.name.slice(0, 1).toUpperCase() : 'U'}
              </Text>
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName} numberOfLines={1}>
                {user.name}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user.email}
              </Text>
              <View style={styles.verifiedBadge}>
                <ShieldCheck size={12} color={COLORS.success} />
                <Text style={styles.verifiedText}>Terverifikasi</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.guestCard}>
            <View style={styles.avatarGuest}>
              <User size={24} color={COLORS.primary} />
            </View>
            <View style={styles.guestDetails}>
              <Text style={styles.guestTitle}>Selamat Datang!</Text>
              <Text style={styles.guestSubtitle}>Masuk untuk akses tiket konser Anda</Text>
              <TouchableOpacity
                style={styles.loginCta}
                activeOpacity={0.8}
                onPress={() => router.push('/(auth)/login' as any)}
              >
                <LogIn size={15} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.loginCtaText}>Masuk / Daftar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Menu List */}
      <ScrollView
        style={styles.menuList}
        contentContainerStyle={{ paddingVertical: SPACING.md }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.menuSectionHeader}>NAVIGASI UTAMA</Text>
        {navItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => {
              if (item.onPress) {
                item.onPress();
              } else if (item.route) {
                router.push(item.route as any);
              }
            }}
          >
            <View style={styles.menuItemLeft}>
              <View style={styles.menuItemIcon}>{item.icon}</View>
              <Text style={styles.menuItemLabel}>{item.label}</Text>
            </View>
            <ChevronRight size={16} color={COLORS.textSubtle} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Drawer Footer with Logout */}
      <View style={styles.footer}>
        {isAuthenticated ? (
          <TouchableOpacity
            style={styles.logoutButton}
            activeOpacity={0.7}
            onPress={handleLogout}
          >
            <LogOut size={18} color={COLORS.danger} style={{ marginRight: SPACING.sm }} />
            <Text style={styles.logoutText}>Keluar dari Akun</Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.footerAppInfo}>
          <Text style={styles.appName}>TIXGOO Mobile</Text>
          <Text style={styles.appVersion}>Versi 1.0.0 (Expo SDK 58)</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  userInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  userEmail: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.success,
    marginLeft: 3,
  },
  guestCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarGuest: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  guestDetails: {
    flex: 1,
  },
  guestTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  guestSubtitle: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
  loginCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.sm,
    alignSelf: 'flex-start',
  },
  loginCtaText: {
    color: '#ffffff',
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
  },
  menuList: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  menuSectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 1,
    paddingHorizontal: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemIcon: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  menuItemLabel: {
    fontSize: FONT_SIZE.base,
    color: COLORS.text,
    fontWeight: '600',
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerBg,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  logoutText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: FONT_SIZE.sm,
  },
  footerAppInfo: {
    alignItems: 'center',
  },
  appName: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  appVersion: {
    fontSize: 10,
    color: COLORS.textSubtle,
    marginTop: 2,
  },
});

export default CustomDrawerContent;
