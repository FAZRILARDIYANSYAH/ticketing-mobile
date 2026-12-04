import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../contexts/AuthContext';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';
import {
  UserPlus,
  Mail,
  Lock,
  User,
  Phone,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react-native';

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    if (!name.trim()) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    if (!email.trim()) {
      setError('Email wajib diisi.');
      return;
    }
    if (!password) {
      setError('Kata sandi wajib diisi.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
      router.replace('/(drawer)/(tabs)' as any);
    } catch (err: any) {
      setError(err.message || 'Pendaftaran akun gagal. Periksa kembali data Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#ffffff' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + SPACING.sm, paddingBottom: insets.bottom + SPACING.xl },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Back Nav */}
        <View style={styles.topNavRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(auth)/login' as any);
              }
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Brand Header */}
        <View style={styles.brandContainer}>
          <Image
            source={require('../../../assets/images/logo-tix.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.headline}>Daftar Akun Baru</Text>
          <Text style={styles.subhead}>
            Lengkapi data diri untuk memesan tiket konser dan mengelola E-Ticket.
          </Text>
        </View>

        {/* Error Alert Box */}
        {error ? (
          <View style={styles.errorBox}>
            <AlertCircle size={17} color={COLORS.danger} style={{ marginRight: SPACING.sm, marginTop: 1 }} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Form Fields Card */}
        <View style={styles.formCard}>
          <Input
            label="Nama Lengkap"
            placeholder="Sesuai kartu identitas"
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (error) setError(null);
            }}
            leftIcon={<User size={18} color={COLORS.textMuted} />}
          />

          <Input
            label="Email"
            placeholder="nama@email.com"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              if (error) setError(null);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon={<Mail size={18} color={COLORS.textMuted} />}
          />

          <Input
            label="Nomor Handphone"
            placeholder="081234567890"
            value={phone}
            onChangeText={(t) => {
              setPhone(t);
              if (error) setError(null);
            }}
            keyboardType="phone-pad"
            leftIcon={<Phone size={18} color={COLORS.textMuted} />}
          />

          <Input
            label="Kata Sandi"
            placeholder="Minimal 6 karakter"
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              if (error) setError(null);
            }}
            isPassword
            leftIcon={<Lock size={18} color={COLORS.textMuted} />}
          />

          <Input
            label="Konfirmasi Kata Sandi"
            placeholder="Ulangi kata sandi"
            value={confirmPassword}
            onChangeText={(t) => {
              setConfirmPassword(t);
              if (error) setError(null);
            }}
            isPassword
            leftIcon={<Lock size={18} color={COLORS.textMuted} />}
          />

          <Button
            title="Daftar Sekarang"
            onPress={handleRegister}
            loading={loading}
            icon={<UserPlus size={18} color="#ffffff" />}
            style={styles.submitBtn}
          />
        </View>

        {/* Link to Login */}
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Sudah memiliki akun? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login' as any)}>
            <Text style={styles.loginLink}>Masuk di sini</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
    marginTop: SPACING.xs,
  },
  logo: {
    width: 140,
    height: 55,
    marginBottom: SPACING.xs,
  },
  headline: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primaryDark,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subhead: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: SPACING.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    fontSize: FONT_SIZE.xs,
    color: COLORS.danger,
    lineHeight: 18,
    fontWeight: '500',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: SPACING.xl,
    ...SHADOWS.subtle,
  },
  submitBtn: {
    marginTop: SPACING.sm,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: SPACING.xl,
  },
  footerText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
  },
  loginLink: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: '#2563eb',
  },
});
