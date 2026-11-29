import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Ticket } from 'lucide-react-native';
import { Header } from '../../../components/common/Header';
import { EmptyState } from '../../../components/common/EmptyState';
import { COLORS, SPACING } from '../../../constants/theme';

export default function TicketsScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  return (
    <View style={styles.container}>
      <Header title="Dompet Tiket Saya" onMenuPress={() => navigation.openDrawer()} />

      <ScrollView contentContainerStyle={styles.content}>
        <EmptyState
          icon={<Ticket size={36} color={COLORS.primary} />}
          title="Dompet Tiket Digital"
          description="E-Ticket resmi ber-QR Code dengan verifikasi check-in pintu masuk siap diimplementasikan pada Phase 5."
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
