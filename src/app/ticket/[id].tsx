import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { orderService } from '../../api/orderService';
import { useAuth } from '../../contexts/AuthContext';
import { IssuedTicket } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Button } from '../../components/common/Button';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';
import { formatDate, formatTime } from '../../utils/date';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  User,
  Receipt,
  AlertCircle,
} from 'lucide-react-native';

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [ticket, setTicket] = useState<IssuedTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTicket = useCallback(async (silent = false) => {
    if (!id) return;
    try {
      if (!silent) setLoading(true);
      const res = await orderService.getMyTickets();
      const list: IssuedTicket[] = Array.isArray(res) ? res : [];
      const match = list.find(
        (t: IssuedTicket) => t.ticket_code === id || t.id === id
      );
      setTicket(match || null);
    } catch (err) {
      console.warn('[TicketDetailScreen] Error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTicket(true);
  };

  const handleSafeBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/(tabs)/tickets' as any);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <LoadingSpinner message="Menyiapkan E-Ticket resmi..." />
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={[styles.container, styles.centered]}>
        <EmptyState
          title="Tiket Tidak Ditemukan"
          description={`Kode tiket "${id}" tidak ditemukan pada dompet tiket akun Anda.`}
          actionTitle="Kembali ke Tiket Saya"
          onActionPress={handleSafeBack}
        />
      </View>
    );
  }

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

  const statusText = isUsed
    ? 'SUDAH DIGUNAKAN'
    : isExpired
    ? 'KEDALUWARSA'
    : isCancelled
    ? 'DIBATALKAN'
    : 'TIKET VALID';

  return (
    <View style={styles.container}>
      {/* App Bar */}
      <View style={[styles.navBar, { paddingTop: insets.top + SPACING.xs }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleSafeBack}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>E-Ticket Konser Resmi</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + SPACING.xl },
        ]}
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
        {/* Ticket Outer Container */}
        <View style={styles.ticketCard}>
          {/* Ticket Header */}
          <View style={styles.ticketCardHeader}>
            <View style={styles.ticketTagRow}>
              <View style={styles.verifiedTag}>
                <Sparkles size={11} color="#ffffff" style={{ marginRight: 4 }} />
                <Text style={styles.verifiedTagText}>OFFICIAL E-TICKET</Text>
              </View>
              <View
                style={[
                  styles.statusChip,
                  isUsed
                    ? styles.statusChipUsed
                    : isInactive
                    ? styles.statusChipDanger
                    : styles.statusChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    isUsed
                      ? { color: COLORS.textMuted }
                      : isInactive
                      ? { color: COLORS.danger }
                      : { color: COLORS.success },
                  ]}
                >
                  {statusText}
                </Text>
              </View>
            </View>

            <Text style={styles.eventTitle}>
              {ticket.event_name || 'Konser Musik Live'}
            </Text>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>
                {categoryLabel.toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Event Metadata */}
          <View style={styles.metaSection}>
            <View style={styles.metaRow}>
              <Calendar size={16} color={COLORS.accent} style={styles.metaIcon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>TANGGAL & WAKTU</Text>
                <Text style={styles.metaVal}>{dateLabel}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <MapPin size={16} color={COLORS.danger} style={styles.metaIcon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>VENUE & LOKASI</Text>
                <Text style={styles.metaVal}>{venueLabel}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <User size={16} color={COLORS.primary} style={styles.metaIcon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>PEMILIK TIKET</Text>
                <Text style={styles.metaVal}>{ownerName}</Text>
              </View>
            </View>

            {ticket.invoice_code ? (
              <View style={styles.metaRow}>
                <Receipt size={16} color={COLORS.textMuted} style={styles.metaIcon} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.metaLabel}>NO. INVOICE</Text>
                  <Text style={styles.metaVal} selectable>
                    #{ticket.invoice_code}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Ticket Perforation / Notch */}
          <View style={styles.notchContainer}>
            <View style={styles.leftNotch} />
            <View style={styles.dashedDivider} />
            <View style={styles.rightNotch} />
          </View>

          {/* QR Code Section */}
          <View style={styles.qrSection}>
            <Text style={styles.qrHint}>
              {isUsed
                ? 'Tiket ini sudah dipakai saat check-in'
                : 'Tunjukkan QR Code kepada petugas di pintu masuk'}
            </Text>

            <View style={[styles.qrBox, isInactive && { opacity: 0.45 }]}>
              {hasBackendQr ? (
                <Image
                  source={{ uri: ticket.qr_code }}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.qrFallbackBox}>
                  <QrCode size={150} color={COLORS.text} strokeWidth={1.5} />
                  <Text style={styles.qrFallbackNote}>
                    Gunakan kode tiket di bawah untuk validasi
                  </Text>
                </View>
              )}
            </View>

            <Text style={styles.codeLabel}>NOMOR TIKET</Text>
            <View style={styles.codePill}>
              <Text style={styles.codeText} selectable>
                {ticket.ticket_code}
              </Text>
            </View>

            <View
              style={[
                styles.noticeBox,
                isInactive && {
                  backgroundColor: COLORS.slate100,
                  borderColor: COLORS.border,
                },
              ]}
            >
              {isInactive ? (
                <AlertCircle
                  size={16}
                  color={COLORS.textMuted}
                  style={{ marginRight: 8 }}
                />
              ) : (
                <ShieldCheck
                  size={16}
                  color={COLORS.success}
                  style={{ marginRight: 8 }}
                />
              )}
              <Text
                style={[
                  styles.noticeText,
                  isInactive && { color: COLORS.textMuted },
                ]}
              >
                {isUsed
                  ? 'Tiket ini telah divalidasi dan sudah digunakan untuk check-in di venue.'
                  : 'Satu kode QR hanya berlaku untuk 1 kali pemindaian check-in masuk venue resmi.'}
              </Text>
            </View>
          </View>
        </View>

        {/* Back Action */}
        <Button
          title="Kembali ke Tiket Saya"
          onPress={handleSafeBack}
          variant="outline"
          style={{ marginTop: SPACING.lg, width: '100%' }}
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
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
  },
  ticketCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xxl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.md,
  },
  ticketCardHeader: {
    backgroundColor: COLORS.slate50,
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  ticketTagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  verifiedTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.6,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  statusChipActive: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  statusChipUsed: {
    backgroundColor: COLORS.slate100,
    borderColor: COLORS.border,
  },
  statusChipDanger: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
    lineHeight: 26,
    marginBottom: SPACING.sm,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.accent,
    letterSpacing: 0.5,
  },
  metaSection: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaIcon: {
    marginRight: SPACING.md,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 0.6,
  },
  metaVal: {
    fontSize: FONT_SIZE.sm + 1,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  notchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    height: 24,
    backgroundColor: '#ffffff',
  },
  leftNotch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: -12,
  },
  dashedDivider: {
    flex: 1,
    height: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    marginHorizontal: 8,
  },
  rightNotch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: -12,
  },
  qrSection: {
    padding: SPACING.lg,
    backgroundColor: COLORS.slate50,
    alignItems: 'center',
  },
  qrHint: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  qrBox: {
    padding: SPACING.md,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  qrImage: {
    width: 204,
    height: 204,
  },
  qrFallbackBox: {
    alignItems: 'center',
    padding: SPACING.sm,
  },
  qrFallbackNote: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSubtle,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  codePill: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
    ...SHADOWS.xs,
  },
  codeText: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1.8,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    width: '100%',
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.success,
    fontWeight: '600',
    lineHeight: 16,
  },
});
