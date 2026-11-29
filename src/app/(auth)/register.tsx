import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '../../components/common/EmptyState';
import { UserPlus } from 'lucide-react-native';
import { COLORS } from '../../constants/theme';

export default function RegisterPlaceholder() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <EmptyState
        icon={<UserPlus size={36} color={COLORS.primary} />}
        title="Halaman Registrasi Akun"
        description="Formulir registrasi akun pembeli baru akan diimplementasikan pada Phase 3."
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
