import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Header } from '../../../components/common/Header';
import { Button } from '../../../components/common/Button';
import { Input } from '../../../components/common/Input';
import { useAuth } from '../../../contexts/AuthContext';
import { userService } from '../../../api/userService';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../../constants/theme';
import {
  User,
  Phone,
  ShieldCheck,
  Ticket,
  Receipt,
  HelpCircle,
  LogOut,
  LogIn,
  Edit3,
  ChevronRight,
  Sparkles,
} from 'lucide-react-native';

export default function ProfileScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { user, isAuthenticated, logout, refreshProfile } = useAuth();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [helpModalVisible, setHelpModalVisible] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      Alert.alert('Peringatan', 'Nama lengkap tidak boleh kosong.');
      return;
    }

    try {
      setSaving(true);
      await userService.updateProfile({ name: name.trim(), phone: phone.trim() });
      await refreshProfile();
      setEditModalVisible(false);
      Alert.alert('Sukses', 'Profil berhasil diperbarui!');
    } catch (err: any) {
      Alert.alert('Gagal', err.message || 'Gagal memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = async () => {
    setShowLogoutModal(false);
    try {
      await logout();
    } catch (err) {
      console.warn('Logout error:', err);
    }
    router.replace('/(auth)/login' as any);
  };

  return (
    <View style={styles.container}>
      <Header onMenuPress={() => navigation.openDrawer()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User Profile Card */}
        {isAuthenticated && user ? (
          <View style={styles.userCard}>
            <View style={styles.avatarRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.name ? user.name.slice(0, 1).toUpperCase() : 'U'}
                </Text>
              </View>
              <View style={styles.userMeta}>
                <Text style={styles.userName} numberOfLines={1}>
                  {user.name}
                </Text>
                <Text style={styles.userEmail} numberOfLines={1}>
                  {user.email}
                </Text>
                <View style={styles.badgeRow}>
                  <View style={styles.verifiedChip}>
                    <ShieldCheck size={11} color={COLORS.success} />
                    <Text style={styles.verifiedText}>Terverifikasi</Text>
                  </View>
                  <View style={styles.roleChip}>
                    <Text style={styles.roleText}>{user.role.toUpperCase()}</Text>
                  </View>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.editProfileBtn}
              activeOpacity={0.8}
              onPress={() => setEditModalVisible(true)}
            >
              <Edit3 size={15} color={COLORS.primary} style={{ marginRight: 6 }} />
              <Text style={styles.editProfileBtnText}>Ubah Identitas</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.guestCard}>
            <View style={styles.guestIconBox}>
              <Sparkles size={28} color={COLORS.primary} />
            </View>
            <Text style={styles.guestTitle}>Akun Belum Masuk</Text>
            <Text style={styles.guestSub}>
              Masuk atau daftar akun TIXGOO untuk memesan tiket konser dan melihat E-Ticket Anda.
            </Text>
            <Button
              title="Masuk / Daftar Akun"
              onPress={() => router.push('/(auth)/login' as any)}
              icon={<LogIn size={18} color="#ffffff" />}
              style={styles.guestLoginBtn}
            />
          </View>
        )}

        {/* Quick Menu Shortcuts */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionHeading}>MENU & LAYANAN</Text>

          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => router.push('/(drawer)/(tabs)/tickets' as any)}
          >
            <View style={styles.menuItemLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: '#eef4ff' }]}>
                <Ticket size={20} color={COLORS.primary} />
              </View>
              <View>
                <Text style={styles.menuLabel}>Dompet Tiket Saya</Text>
                <Text style={styles.menuSublabel}>Lihat E-Ticket & QR Code aktif</Text>
              </View>
            </View>
            <ChevronRight size={18} color={COLORS.textSubtle} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => router.push('/(drawer)/(tabs)/transactions' as any)}
          >
            <View style={styles.menuItemLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: '#f0fdf4' }]}>
                <Receipt size={20} color={COLORS.success} />
              </View>
              <View>
                <Text style={styles.menuLabel}>Riwayat Transaksi</Text>
                <Text style={styles.menuSublabel}>Daftar invoice dan status pembayaran</Text>
              </View>
            </View>
            <ChevronRight size={18} color={COLORS.textSubtle} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => setHelpModalVisible(true)}
          >
            <View style={styles.menuItemLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: '#fff7ed' }]}>
                <HelpCircle size={20} color="#f97316" />
              </View>
              <View>
                <Text style={styles.menuLabel}>Pusat Bantuan 24/7</Text>
                <Text style={styles.menuSublabel}>FAQ dan bantuan pemesanan</Text>
              </View>
            </View>
            <ChevronRight size={18} color={COLORS.textSubtle} />
          </TouchableOpacity>
        </View>

        {/* Logout Button */}
        {isAuthenticated ? (
          <View style={styles.logoutSection}>
            <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.7} onPress={handleLogout}>
              <LogOut size={18} color={COLORS.danger} style={{ marginRight: SPACING.sm }} />
              <Text style={styles.logoutBtnText}>Keluar dari Akun</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* App Info Footer */}
        <View style={styles.appInfoSection}>
          <Text style={styles.appName}>TIXGOO Mobile Platform</Text>
          <Text style={styles.appTagline}>Your Ticket, Your Moment.</Text>
          <Text style={styles.appVersion}>Versi 1.0.0 (Official Release)</Text>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ubah Identitas Akun</Text>
            <Text style={styles.modalSub}>Perbarui nama lengkap dan nomor telepon kontak Anda.</Text>

            <Input
              label="Nama Lengkap"
              value={name}
              onChangeText={setName}
              placeholder="Nama lengkap sesuai KTP"
              leftIcon={<User size={18} color={COLORS.textMuted} />}
            />

            <Input
              label="Nomor Handphone"
              value={phone}
              onChangeText={setPhone}
              placeholder="08xxxxxxxxxx"
              keyboardType="phone-pad"
              leftIcon={<Phone size={18} color={COLORS.textMuted} />}
            />

            <View style={styles.modalActions}>
              <Button
                title="Batal"
                variant="outline"
                onPress={() => setEditModalVisible(false)}
                style={{ flex: 1, marginRight: SPACING.sm }}
              />
              <Button
                title="Simpan"
                onPress={handleSaveProfile}
                loading={saving}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalCard}>
            <View style={styles.confirmIconBox}>
              <LogOut size={26} color={COLORS.danger} />
            </View>
            <Text style={styles.confirmTitle}>Konfirmasi Keluar</Text>
            <Text style={styles.confirmDesc}>
              Apakah Anda yakin ingin keluar dari akun TIXGOO Anda?
            </Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.confirmCancelBtn}
                onPress={() => setShowLogoutModal(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.confirmCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmLogoutBtn}
                onPress={handleConfirmLogout}
                activeOpacity={0.85}
              >
                <Text style={styles.confirmLogoutText}>Ya, Keluar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Help Modal */}
      <Modal
        visible={helpModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setHelpModalVisible(false)}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalCard}>
            <View style={[styles.confirmIconBox, { backgroundColor: '#eff6ff' }]}>
              <HelpCircle size={26} color={COLORS.primary} />
            </View>
            <Text style={styles.confirmTitle}>Pusat Bantuan TIXGOO</Text>
            <Text style={styles.confirmDesc}>
              Tim Customer Care kami siap membantu kendala tiket & transaksi Anda 24/7 melalui email support@tixgoo.com atau WhatsApp resmi.
            </Text>
            <TouchableOpacity
              style={styles.confirmSingleBtn}
              onPress={() => setHelpModalVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.confirmSingleBtnText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl * 2,
  },
  userCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    fontSize: FONT_SIZE.base + 1,
    fontWeight: '800',
    color: COLORS.text,
  },
  userEmail: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: SPACING.xs + 2,
  },
  verifiedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.success,
    marginLeft: 3,
  },
  roleChip: {
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  roleText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.primary,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.lg,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editProfileBtnText: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '700',
    color: COLORS.primary,
  },
  guestCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  guestIconBox: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  guestTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  guestSub: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: SPACING.md,
  },
  guestLoginBtn: {
    width: '100%',
  },
  menuSection: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 0.8,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 4,
    paddingHorizontal: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  menuLabel: {
    fontSize: FONT_SIZE.sm + 1,
    fontWeight: '700',
    color: COLORS.text,
  },
  menuSublabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  logoutSection: {
    marginBottom: SPACING.lg,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  logoutBtnText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.danger,
  },
  appInfoSection: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  appName: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '800',
    color: COLORS.textMuted,
  },
  appTagline: {
    fontSize: 11,
    color: COLORS.textSubtle,
    marginTop: 2,
  },
  appVersion: {
    fontSize: 10,
    color: COLORS.textSubtle,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl * 2,
  },
  modalTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  modalSub: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: SPACING.md,
  },
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  confirmModalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    ...SHADOWS.elevated,
  },
  confirmIconBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#fff1f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  confirmTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  confirmDesc: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  confirmActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  confirmCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  confirmLogoutBtn: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmLogoutText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: '#ffffff',
  },
  confirmSingleBtn: {
    width: '100%',
    height: 44,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmSingleBtnText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: '#ffffff',
  },
});
