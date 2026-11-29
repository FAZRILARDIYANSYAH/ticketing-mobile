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
import { COLORS, SPACING, RADIUS, FONT_SIZE } from '../../constants/theme';
import { UserPlus, Mail, Lock, User, Phone, ArrowLeft, AlertCircle } from 'lucide-react-native';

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
      setError(err.message || 'Pendaftaran gagal. Email mungkin sudah terdaftar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + SPACING.md, paddingBottom: insets.bottom + SPACING.xl },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={20} color={COLORS.text} />
          <Text style={styles.backBtnText}>Kembali</Text>
        </TouchableOpacity>

        {/* Brand Header */}
        <View style={styles.brandContainer}>
          <Image
            source={require('../../../assets/images/logo-tix.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.headline}>Daftar Akun Baru</Text>
          <Text style={styles.subhead}>
            Mulai pengalaman menonton konser terbaik dengan akun resmi TIXGOO.
          </Text>
        </View>

        {/* Error Alert Box */}
        {error ? (
          <View style={styles.errorBox}>
            <AlertCircle size={18} color={COLORS.danger} style={{ marginRight: SPACING.sm }} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Form Fields */}
        <View style={styles.formCard}>
          <Input
            label="Nama Lengkap"
            placeholder="Sesuai KTP / Identitas"
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (error) setError(null);
            }}
            leftIcon={<User size={18} color={COLORS.textMuted} />}
          />

          <Input
            label="Email Aktif"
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
            label="Nomor Handphone (WhatsApp)"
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
            label="Kata Sandi (Minimal 6 Karakter)"
            placeholder="Buat kata sandi..."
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
            placeholder="Ulangi kata sandi..."
            value={confirmPassword}
            onChangeText={(t) => {
              setConfirmPassword(t);
              if (error) setError(null);
            }}
            isPassword
            leftIcon={<Lock size={18} color={COLORS.textMuted} />}
          />

          <Button
            title="Daftar Akun Sekarang"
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
    paddingHorizontal: SPACING.lg,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    alignSelf: 'flex-start',
  },
  backBtnText: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 6,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  logo: {
    width: 130,
    height: 44,
    marginBottom: SPACING.sm,
  },
  headline: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 4,
  },
  subhead: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: SPACING.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
    borderWidth: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    fontSize: FONT_SIZE.xs,
    color: COLORS.danger,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: '#ffffff',
  },
  submitBtn: {
    marginTop: SPACING.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.xl,
  },
  footerText: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
  },
  loginLink: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
