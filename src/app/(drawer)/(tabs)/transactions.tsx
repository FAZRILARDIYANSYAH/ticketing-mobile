import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Receipt } from 'lucide-react-native';
import { Header } from '../../../components/common/Header';
import { EmptyState } from '../../../components/common/EmptyState';
import { COLORS, SPACING } from '../../../constants/theme';

export default function TransactionsScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  return (
    <View style={styles.container}>
      <Header title="Riwayat Transaksi" onMenuPress={() => navigation.openDrawer()} />

      <ScrollView contentContainerStyle={styles.content}>
        <EmptyState
          icon={<Receipt size={36} color={COLORS.primary} />}
          title="Riwayat Pembelian & Invoice"
          description="Daftar invoice, status pelunasan Midtrans, dan rincian transaksi siap diimplementasikan pada Phase 5."
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  content: {
    flexGrow: 1,
    padding: SPACING.lg,
    justifyContent: 'center',
  },
});
