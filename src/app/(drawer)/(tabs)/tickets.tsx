import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useNavigation, useFocusEffect } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Header } from '../../../components/common/Header';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { EmptyState } from '../../../components/common/EmptyState';
import { useAuth } from '../../../contexts/AuthContext';
import { orderService } from '../../../api/orderService';
import { IssuedTicket } from '../../../types';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../../constants/theme';
import { formatDate, formatTime } from '../../../utils/date';
import {
  TicketCheck,
  Calendar,
  MapPin,
  QrCode,
  User,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react-native';

export default function MyTicketsScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { user, isAuthenticated } = useAuth();

  const [tickets, setTickets] = useState<IssuedTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = useCallback(async (silent = false) => {
    if (!isAuthenticated) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      if (!silent) setLoading(true);
      setError(null);
      const res = await orderService.getMyTickets();
      setTickets(Array.isArray(res) ? res : []);
    } catch (err: any) {
      console.warn('[MyTicketsScreen] Error fetching:', err);
      setError(err.message || 'Gagal mengambil data tiket konser.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      fetchTickets();
    }, [fetchTickets])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTickets(true);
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
            <Text style={styles.headerTagText}>DOMPET TIKET KONSERMU</Text>
          </View>
          <Text style={styles.title}>Tiket Saya</Text>
          <Text style={styles.subtitle}>
            Tunjukkan QR Code E-Ticket ini kepada petugas check-in di venue saat hari konser berlangsung.
          </Text>
        </View>

        {loading ? (
          <View style={{ paddingVertical: SPACING.xl * 2 }}>
            <LoadingSpinner message="Mengambil tiket konser Anda..." />
          </View>
        ) : error ? (
          <View style={styles.errorBox}>
            <AlertCircle size={32} color={COLORS.danger} style={{ marginBottom: SPACING.sm }} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => fetchTickets()}>
              <Text style={styles.retryBtnText}>Coba Lagi</Text>
            </TouchableOpacity>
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
            const isCancelled = ticket.status === 'cancelled';
            const isInactive = isUsed || isExpired || isCancelled;

            const categoryLabel =
              ticket.ticket_category || ticket.category_name || 'Tiket Konser';
            const ownerName =
              ticket.owner_name || ticket.holder_name || user?.name || 'Pengunjung Konser';
            const venueLabel = ticket.venue
              ? ticket.city
                ? `${ticket.venue}, ${ticket.city}`
                : ticket.venue
              : ticket.city || 'Venue Konser Utama';
            const dateLabel = `${formatDate(ticket.event_date)}${
              ticket.event_time ? ` · ${formatTime(ticket.event_time)}` : ''
            }`;
            const hasBackendQr = Boolean(
              ticket.qr_code && ticket.qr_code.startsWith('data:image')
            );

            const statusLabel = isUsed
              ? 'Sudah Digunakan'
              : isExpired
              ? 'Kedaluwarsa'
              : isCancelled
              ? 'Dibatalkan'
              : 'Aktif';

            return (
              <TouchableOpacity
                key={ticket.id}
                style={[styles.ticketCard, isInactive && { opacity: 0.72 }]}
                activeOpacity={0.88}
                onPress={() =>
                  router.push(`/ticket/${ticket.ticket_code || ticket.id}` as any)
                }
              >
                {/* Status Header */}
                <View style={styles.ticketHeader}>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText} numberOfLines={1}>
                      {categoryLabel.toUpperCase()}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      isUsed
                        ? styles.statusPillUsed
                        : isExpired || isCancelled
                        ? styles.statusPillDanger
                        : styles.statusPillActive,
                    ]}
                  >
                    {isInactive ? (
                      <AlertCircle
                        size={12}
                        color={isUsed ? COLORS.textMuted : COLORS.danger}
                      />
                    ) : (
                      <CheckCircle2 size={12} color={COLORS.success} />
                    )}
                    <Text
                      style={[
                        styles.statusPillText,
                        isUsed
                          ? { color: COLORS.textMuted }
                          : isExpired || isCancelled
                          ? { color: COLORS.danger }
                          : { color: COLORS.success },
                      ]}
                    >
                      {statusLabel}
                    </Text>
                  </View>
                </View>

                {/* Event Info */}
                <Text style={styles.eventTitle} numberOfLines={2}>
                  {ticket.event_name || 'Konser Musik Live'}
                </Text>

                <View style={styles.metaRow}>
                  <Calendar size={14} color={COLORS.accent} style={{ marginRight: 6 }} />
                  <Text style={styles.metaText}>{dateLabel}</Text>
                </View>

                <View style={styles.metaRow}>
                  <MapPin size={14} color={COLORS.danger} style={{ marginRight: 6 }} />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {venueLabel}
                  </Text>
                </View>

                <View style={styles.metaRow}>
                  <User size={14} color={COLORS.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.metaText} numberOfLines={1}>
                    Pemilik tiket:{' '}
                    <Text style={styles.ownerBold}>{ownerName}</Text>
                  </Text>
                </View>

                {/* Dashed Separator with Notches */}
                <View style={styles.notchRow}>
                  <View style={styles.notchLeft} />
                  <View style={styles.ticketDashed} />
                  <View style={styles.notchRight} />
                </View>

                {/* Code, Mini QR Preview & CTA */}
                <View style={styles.ticketFooter}>
                  <View style={styles.footerLeft}>
                    <Text style={styles.ticketCodeLabel}>Nomor tiket</Text>
                    <View style={styles.codePill}>
                      <Text style={styles.ticketCode} selectable>
                        {ticket.ticket_code}
                      </Text>
                    </View>
                    <View style={styles.qrActionBtn}>
                      <QrCode size={15} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.qrActionText}>Tampilkan E-Ticket</Text>
                    </View>
                  </View>

                  <View style={styles.miniQrWrap}>
                    <View style={[styles.miniQrBox, isInactive && { opacity: 0.4 }]}>
                      {hasBackendQr ? (
                        <Image
                          source={{ uri: ticket.qr_code }}
                          style={styles.miniQrImg}
                          resizeMode="contain"
                        />
                      ) : (
                        <QrCode size={58} color={COLORS.text} strokeWidth={1.6} />
                      )}
                    </View>
                    <Text style={styles.miniQrCaption}>
                      {isUsed ? 'Sudah dipakai' : 'Scan check-in'}
                    </Text>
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
    backgroundColor: COLORS.surface,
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
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  errorText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.danger,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  retryBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.md,
  },
  retryBtnText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.danger,
  },
  ticketCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xxl,
    padding: SPACING.md + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.sm + 2,
  },
  categoryBadge: {
    flexShrink: 1,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.accent,
    letterSpacing: 0.4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  statusPillActive: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  statusPillUsed: {
    backgroundColor: COLORS.slate100,
    borderColor: COLORS.border,
  },
  statusPillDanger: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 24,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  metaText: {
    flex: 1,
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textSecondary,
  },
  ownerBold: {
    fontWeight: '700',
    color: COLORS.text,
  },
  notchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.md,
    marginHorizontal: -(SPACING.md + 2),
  },
  notchLeft: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: -9,
  },
  ticketDashed: {
    flex: 1,
    height: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    marginHorizontal: 6,
  },
  notchRight: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: -9,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  footerLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  ticketCodeLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSubtle,
    marginBottom: 4,
  },
  codePill: {
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 10,
  },
  ticketCode: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.8,
  },
  qrActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  qrActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  miniQrWrap: {
    alignItems: 'center',
  },
  miniQrBox: {
    width: 82,
    height: 82,
    padding: 6,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.xs,
  },
  miniQrImg: {
    width: '100%',
    height: '100%',
  },
  miniQrCaption: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 4,
  },
});
