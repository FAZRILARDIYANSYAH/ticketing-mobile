import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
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
  AlertTriangle,
} from 'lucide-react-native';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';

export const CustomDrawerContent: React.FC = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [infoModal, setInfoModal] = useState<{ visible: boolean; title: string; message: string }>({
    visible: false,
    title: '',
    message: '',
  });

  const handleConfirmLogout = async () => {
    setShowLogoutModal(false);
    try {
      await logout();
    } catch (err) {
      console.warn('Logout error:', err);
    }
    router.replace('/(auth)/login' as any);
  };

  const openInfo = (title: string, message: string) => {
    setInfoModal({ visible: true, title, message });
  };

  const navItems = [
    {
      label: 'Profil Pengguna',
      icon: <User size={20} color={COLORS.primary} />,
      route: '/(drawer)/(tabs)/profile',
    },
    {
      label: 'Dompet Tiket Saya',
      icon: <Ticket size={20} color={COLORS.primary} />,
      route: '/(drawer)/(tabs)/tickets',
    },
    {
      label: 'Riwayat Transaksi',
      icon: <Receipt size={20} color={COLORS.primary} />,
      route: '/(drawer)/(tabs)/transactions',
    },
    {
      label: 'Pusat Bantuan',
      icon: <HelpCircle size={20} color={COLORS.textMuted} />,
      onPress: () => {
        openInfo(
          'Pusat Bantuan TIXGOO',
          'Layanan Customer Support TIXGOO siap melayani Anda 24/7 melalui email support@tixgoo.com atau WhatsApp resmi.'
        );
      },
    },
    {
      label: 'Tentang TIXGOO',
      icon: <Info size={20} color={COLORS.textMuted} />,
      onPress: () => {
        openInfo(
          'Tentang TIXGOO',
          'TIXGOO adalah platform ticketing konser & festival musik resmi modern. Your Ticket, Your Moment.'
        );
      },
    },
    {
      label: 'Pengaturan Aplikasi',
      icon: <Settings size={20} color={COLORS.textMuted} />,
      onPress: () => {
        openInfo('Pengaturan Aplikasi', 'Aplikasi TIXGOO Mobile versi 1.0.0 sudah optimal.');
      },
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Drawer User Header Card (Clickable to profile) */}
      <TouchableOpacity
        style={styles.header}
        activeOpacity={0.85}
        onPress={() => router.push('/(drawer)/(tabs)/profile')}
      >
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
            <ChevronRight size={16} color={COLORS.textSubtle} />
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
      </TouchableOpacity>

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
            activeOpacity={0.75}
            onPress={() => setShowLogoutModal(true)}
          >
            <LogOut size={18} color={COLORS.danger} style={{ marginRight: SPACING.sm }} />
            <Text style={styles.logoutText}>Keluar dari Akun</Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.footerAppInfo}>
          <Text style={styles.appName}>TIXGOO Mobile</Text>
          <Text style={styles.appVersion}>Versi 1.0.0 (Official)</Text>
        </View>
      </View>

      {/* Custom Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBox}>
              <LogOut size={26} color={COLORS.danger} />
            </View>
            <Text style={styles.modalTitle}>Konfirmasi Keluar</Text>
            <Text style={styles.modalMessage}>
              Apakah Anda yakin ingin keluar dari akun TIXGOO?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowLogoutModal(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmLogout}
                activeOpacity={0.85}
              >
                <Text style={styles.modalConfirmText}>Ya, Keluar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Info Dialog Modal */}
      <Modal
        visible={infoModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoModal({ visible: false, title: '', message: '' })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{infoModal.title}</Text>
            <Text style={styles.modalMessage}>{infoModal.message}</Text>
            <TouchableOpacity
              style={styles.modalSingleBtn}
              onPress={() => setInfoModal({ visible: false, title: '', message: '' })}
              activeOpacity={0.8}
            >
              <Text style={styles.modalSingleBtnText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    backgroundColor: '#fafbfc',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  userInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  avatarText: {
    fontSize: 20,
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
    marginTop: 3,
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
    fontSize: 10,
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
    fontSize: FONT_SIZE.sm + 1,
    color: COLORS.text,
    fontWeight: '600',
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    backgroundColor: '#fafbfc',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff1f2',
    paddingVertical: SPACING.sm + 4,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#fecdd3',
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

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    ...SHADOWS.elevated,
  },
  modalIconBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#fff1f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  modalMessage: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: '#ffffff',
  },
  modalSingleBtn: {
    width: '100%',
    height: 44,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSingleBtnText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: '#ffffff',
  },
});

export default CustomDrawerContent;
