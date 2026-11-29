import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { User } from 'lucide-react-native';
import { Header } from '../../../components/common/Header';
import { EmptyState } from '../../../components/common/EmptyState';
import { COLORS, SPACING } from '../../../constants/theme';

export default function ProfileScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  return (
    <View style={styles.container}>
      <Header title="Profil Akun" onMenuPress={() => navigation.openDrawer()} />

      <ScrollView contentContainerStyle={styles.content}>
        <EmptyState
          icon={<User size={36} color={COLORS.primary} />}
          title="Manajemen Akun & Profil"
          description="Informasi pengguna, ubah kontak, serta pengaturan sesi siap diimplementasikan pada Phase 3 & 4."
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
