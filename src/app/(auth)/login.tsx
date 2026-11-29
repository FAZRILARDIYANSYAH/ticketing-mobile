import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '../../components/common/EmptyState';
import { LogIn } from 'lucide-react-native';
import { COLORS } from '../../constants/theme';

export default function LoginPlaceholder() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <EmptyState
        icon={<LogIn size={36} color={COLORS.primary} />}
        title="Halaman Masuk (Login)"
        description="Formulir login dan autentikasi JWT akan diimplementasikan pada Phase 3."
        actionTitle="Kembali ke Beranda"
        onActionPress={() => router.replace('/(drawer)/(tabs)' as any)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
  },
});
