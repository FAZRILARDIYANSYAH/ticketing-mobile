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
import { LogIn, Mail, Lock, ArrowLeft, AlertCircle } from 'lucide-react-native';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim()) {
      setError('Email wajib diisi.');
      return;
    }
    if (!password) {
      setError('Kata sandi wajib diisi.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await login({ email: email.trim(), password });
      router.replace('/(drawer)/(tabs)' as any);
    } catch (err: any) {
      setError(err.message || 'Email atau kata sandi tidak sesuai.');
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
          <Text style={styles.headline}>Selamat Datang!</Text>
          <Text style={styles.subhead}>
            Masuk untuk mengakses dompet tiket konser dan riwayat transaksimu.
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
            label="Email Akun"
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
            label="Kata Sandi"
            placeholder="Masukkan kata sandi..."
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              if (error) setError(null);
            }}
            isPassword
            leftIcon={<Lock size={18} color={COLORS.textMuted} />}
          />

          <Button
            title="Masuk Sekarang"
            onPress={handleLogin}
            loading={loading}
            icon={<LogIn size={18} color="#ffffff" />}
            style={styles.submitBtn}
          />
        </View>

        {/* Link to Register */}
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Belum punya akun TIXGOO? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register' as any)}>
            <Text style={styles.registerLink}>Daftar Sekarang</Text>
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
    marginBottom: SPACING.lg,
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
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 140,
    height: 48,
    marginBottom: SPACING.md,
  },
  headline: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 6,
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
  registerLink: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
