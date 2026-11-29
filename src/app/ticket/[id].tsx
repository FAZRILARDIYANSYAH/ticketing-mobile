import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { EmptyState } from '../../components/common/EmptyState';
import { QrCode } from 'lucide-react-native';
import { COLORS } from '../../constants/theme';

export default function TicketDetailPlaceholder() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <EmptyState
        icon={<QrCode size={36} color={COLORS.primary} />}
        title="Detail E-Ticket Konser"
        description={`Halaman digital boarding pass e-ticket dengan QR Code scanner-ready (ID Tiket: ${id}) siap diimplementasikan pada Phase 5.`}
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
