import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { EmptyState } from '../../components/common/EmptyState';
import { ShoppingBag } from 'lucide-react-native';
import { COLORS } from '../../constants/theme';

export default function CheckoutPlaceholder() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <EmptyState
        icon={<ShoppingBag size={36} color={COLORS.primary} />}
        title="Alur Checkout Tiket"
        description={`Halaman pemilihan tiket, data pengunjung bundling, dan pembayaran Midtrans (Event ID: ${id}) siap diimplementasikan pada Phase 5.`}
        actionTitle="Kembali"
        onActionPress={() => router.back()}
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
