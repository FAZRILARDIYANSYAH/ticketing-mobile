import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Compass } from 'lucide-react-native';
import { Header } from '../../../components/common/Header';
import { EmptyState } from '../../../components/common/EmptyState';
import { COLORS, SPACING } from '../../../constants/theme';

export default function ExploreScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  return (
    <View style={styles.container}>
      <Header title="Jelajahi Konser" onMenuPress={() => navigation.openDrawer()} />

      <ScrollView contentContainerStyle={styles.content}>
        <EmptyState
          icon={<Compass size={36} color={COLORS.primary} />}
          title="Eksplorasi Konser & Event"
          description="Katalog event, filter genre musik, dan pencarian instan siap diimplementasikan pada Phase 4."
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
