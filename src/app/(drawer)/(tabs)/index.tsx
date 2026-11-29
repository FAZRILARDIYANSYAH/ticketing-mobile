import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Header } from '../../../components/common/Header';
import { COLORS, SPACING, FONT_SIZE, RADIUS, SHADOWS } from '../../../constants/theme';
import { Sparkles } from 'lucide-react-native';

export default function HomeScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  return (
    <View style={styles.container}>
      <Header onMenuPress={() => navigation.openDrawer()} />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome Banner Card */}
        <View style={styles.welcomeCard}>
          <View style={styles.tag}>
            <Sparkles size={12} color="#ffffff" style={{ marginRight: 4 }} />
            <Text style={styles.tagText}>OFFICIAL TICKETING</Text>
          </View>
          <Text style={styles.welcomeHeadline}>
            Your Ticket,{'\n'}Your Moment.
          </Text>
          <Text style={styles.welcomeSubhead}>
            Temukan tiket konser, festival musik, dan pertunjukan langsung impian Anda dengan aman dan resmi di TIXGOO.
          </Text>
        </View>

        {/* Foundation Status Card */}
        <View style={styles.statusSection}>
          <Text style={styles.sectionTitle}>Status Fondasi Mobile (Phase 2)</Text>
          <View style={styles.statusCard}>
            <View style={styles.statusItem}>
              <View style={styles.statusDot} />
              <Text style={styles.statusLabel}>Expo SDK 58 & TypeScript</Text>
              <Text style={styles.statusValue}>Aktif</Text>
            </View>
            <View style={styles.statusItem}>
              <View style={styles.statusDot} />
              <Text style={styles.statusLabel}>Axios Centralized API Client</Text>
              <Text style={styles.statusValue}>Terkoneksi</Text>
            </View>
            <View style={styles.statusItem}>
              <View style={styles.statusDot} />
              <Text style={styles.statusLabel}>AsyncStorage & AuthContext</Text>
              <Text style={styles.statusValue}>Siap</Text>
            </View>
            <View style={styles.statusItem}>
              <View style={styles.statusDot} />
              <Text style={styles.statusLabel}>Bottom Tabs & Drawer Nav</Text>
              <Text style={styles.statusValue}>5 Tab + Drawer</Text>
            </View>
          </View>
        </View>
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
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  welcomeCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.xl,
    ...SHADOWS.card,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
    marginBottom: SPACING.md,
  },
  tagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  welcomeHeadline: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
    lineHeight: 32,
    marginBottom: SPACING.sm,
  },
  welcomeSubhead: {
    fontSize: FONT_SIZE.sm,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 20,
  },
  statusSection: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  statusCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.subtle,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.success,
    marginRight: SPACING.md,
  },
  statusLabel: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  statusValue: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.success,
    fontWeight: '800',
  },
});
