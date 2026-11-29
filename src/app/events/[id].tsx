import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { EmptyState } from '../../components/common/EmptyState';
import { Calendar } from 'lucide-react-native';
import { COLORS } from '../../constants/theme';

export default function EventDetailPlaceholder() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <EmptyState
        icon={<Calendar size={36} color={COLORS.primary} />}
        title="Detail Event Konser"
        description={`Halaman detail event (ID: ${id}) dengan poster, metadata jadwal, dan line-up artis siap diimplementasikan pada Phase 4.`}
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
