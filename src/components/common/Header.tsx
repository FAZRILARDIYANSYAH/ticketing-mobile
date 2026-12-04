import React from 'react';
import { View, Image, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Menu } from 'lucide-react-native';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';

export interface HeaderProps {
  title?: string;
  onMenuPress?: () => void;
  rightAction?: React.ReactNode;
  showBack?: boolean;
  onBackPress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  onMenuPress,
  rightAction,
}) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.xs }]}>
      <View style={styles.content}>
        {/* Tombol Buka Drawer */}
        <TouchableOpacity
          onPress={onMenuPress}
          activeOpacity={0.7}
          style={styles.iconButton}
          accessibilityLabel="Buka Menu Navigasi"
        >
          <Menu size={22} color={COLORS.primary} />
        </TouchableOpacity>

        {/* Logo / Judul Header */}
        <View style={styles.centerContainer}>
          {title ? (
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/(drawer)/(tabs)' as any)}
            >
              <Image
                source={require('../../../assets/images/logo-tix.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Aksi Kanan (Avatar Profil / Notifikasi) */}
        <View style={styles.rightContainer}>
          {rightAction ? (
            rightAction
          ) : isAuthenticated && user ? (
            <TouchableOpacity
              onPress={() => router.push('/(drawer)/(tabs)/profile' as any)}
              activeOpacity={0.8}
              style={styles.avatarMini}
            >
              <Text style={styles.avatarText}>
                {user.name ? user.name.slice(0, 1).toUpperCase() : 'U'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.iconButtonEmpty} />
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    paddingBottom: SPACING.sm,
    ...SHADOWS.subtle,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    height: 48,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.slate50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  iconButtonEmpty: {
    width: 38,
    height: 38,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.sm,
  },
  logo: {
    width: 120,
    height: 32,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primary,
  },
  rightContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  avatarMini: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
});

export default Header;
