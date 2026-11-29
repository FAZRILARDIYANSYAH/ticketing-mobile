import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Header } from '../../../components/common/Header';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { EmptyState } from '../../../components/common/EmptyState';
import { useAuth } from '../../../contexts/AuthContext';
import { orderService } from '../../../api/orderService';
import { IssuedTicket } from '../../../types';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../../constants/theme';
import { formatDate } from '../../../utils/date';
import {
  TicketCheck,
  Calendar,
  MapPin,
  QrCode,
} from 'lucide-react-native';

export default function MyTicketsScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { isAuthenticated } = useAuth();

  const [tickets, setTickets] = useState<IssuedTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTickets = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setLoading(true);
      const res = await orderService.getMyTickets();
      setTickets(Array.isArray(res) ? res : []);
    } catch (err) {
      console.warn('[MyTicketsScreen] Error fetching:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTickets();
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <Header onMenuPress={() => navigation.openDrawer()} />
        <View style={styles.centeredContent}>
          <EmptyState
            title="Masuk untuk Melihat Tiket"
            description="Silakan masuk ke akun TIXGOO Anda untuk melihat daftar tiket konser yang telah Anda beli."
            actionTitle="Masuk / Daftar Akun"
            onActionPress={() => router.push('/(auth)/login' as any)}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header onMenuPress={() => navigation.openDrawer()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Header Title Section */}
        <View style={styles.headerTitleBox}>
          <View style={styles.headerTag}>
            <TicketCheck size={13} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.headerTagText}>DOMPET TIKET RESMI</Text>
          </View>
          <Text style={styles.title}>Tiket Konser Saya</Text>
          <Text style={styles.subtitle}>
            Tunjukkan kode tiket atau QR Code kepada petugas check-in di pintu masuk venue.
          </Text>
        </View>

        {loading ? (
          <View style={{ paddingVertical: SPACING.xl * 2 }}>
            <LoadingSpinner message="Mengambil tiket konser Anda..." />
          </View>
        ) : tickets.length === 0 ? (
          <EmptyState
            title="Belum Ada Tiket Konser"
            description="Anda belum memiliki tiket konser aktif saat ini. Jelajahi konser impian Anda sekarang!"
            actionTitle="Jelajahi Konser"
            onActionPress={() => router.push('/(drawer)/(tabs)/explore' as any)}
          />
        ) : (
          tickets.map((ticket) => {
            const isUsed = ticket.status === 'used';
            const isExpired = ticket.status === 'expired';
            return (
              <TouchableOpacity
                key={ticket.id}
                style={[styles.ticketCard, (isUsed || isExpired) && { opacity: 0.65 }]}
                activeOpacity={0.85}
                onPress={() => router.push(`/ticket/${ticket.ticket_code || ticket.id}` as any)}
              >
                {/* Status Header */}
                <View style={styles.ticketHeader}>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText}>
                      {ticket.category_name || 'KATEGORI TIKET'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      isUsed
                        ? { backgroundColor: '#f3f4f6' }
                        : isExpired
                        ? { backgroundColor: COLORS.dangerBg }
                        : { backgroundColor: COLORS.successBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        isUsed
                          ? { color: COLORS.textMuted }
                          : isExpired
                          ? { color: COLORS.danger }
                          : { color: COLORS.success },
                      ]}
                    >
                      {isUsed ? 'Digunakan' : isExpired ? 'Kedaluwarsa' : 'Aktif (Siap Pakai)'}
                    </Text>
                  </View>
                </View>

                {/* Event Info */}
                <Text style={styles.eventTitle} numberOfLines={2}>
                  {ticket.event_name || 'Konser Musik TIXGOO'}
                </Text>

                <View style={styles.metaRow}>
                  <Calendar size={13} color={COLORS.textMuted} style={{ marginRight: 5 }} />
                  <Text style={styles.metaText}>{formatDate(ticket.event_date)}</Text>
                </View>

                <View style={styles.metaRow}>
                  <MapPin size={13} color={COLORS.textMuted} style={{ marginRight: 5 }} />
                  <Text style={styles.metaText}>{ticket.venue || 'Venue Konser'}</Text>
                </View>

                {/* Dashed Separator */}
                <View style={styles.ticketDashed} />

                {/* Code & Visitor */}
                <View style={styles.ticketFooter}>
                  <View>
                    <Text style={styles.ticketCodeLabel}>KODE TIKET</Text>
                    <Text style={styles.ticketCode}>{ticket.ticket_code}</Text>
                    {ticket.holder_name ? (
                      <Text style={styles.holderName}>Pemilik: {ticket.holder_name}</Text>
                    ) : null}
                  </View>

                  <View style={styles.qrActionBtn}>
                    <QrCode size={18} color={COLORS.primary} style={{ marginRight: 4 }} />
                    <Text style={styles.qrActionText}>Lihat QR</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centeredContent: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.md,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl * 2,
  },
  headerTitleBox: {
    marginBottom: SPACING.lg,
  },
  headerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginBottom: 6,
  },
  headerTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  ticketCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  categoryBadge: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.5,
  },
  statusPill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  eventTitle: {
    fontSize: FONT_SIZE.base + 1,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 22,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  ticketDashed: {
    height: 1,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderStyle: 'dashed',
    marginVertical: SPACING.md,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketCodeLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 0.8,
  },
  ticketCode: {
    fontSize: FONT_SIZE.sm + 1,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
    marginTop: 1,
  },
  holderName: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  qrActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  qrActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
