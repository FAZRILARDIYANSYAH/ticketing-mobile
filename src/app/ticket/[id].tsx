import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { orderService } from '../../api/orderService';
import { IssuedTicket } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Button } from '../../components/common/Button';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';
import { formatDate } from '../../utils/date';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react-native';

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [ticket, setTicket] = useState<IssuedTicket | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTicket = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await orderService.getMyTickets();
      const list: IssuedTicket[] = Array.isArray(res) ? res : [];
      const match = list.find((t: IssuedTicket) => t.ticket_code === id || t.id === id);
      setTicket(match || null);
    } catch (err) {
      console.warn('[TicketDetailScreen] Error:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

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
          onActionPress={() => router.back()}
        />
      </View>
    );
  }

  const isUsed = ticket.status === 'used';

  return (
    <View style={styles.container}>
      {/* App Bar */}
      <View style={[styles.navBar, { paddingTop: insets.top + SPACING.xs }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>E-Ticket Konser</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + SPACING.xl }]}
        showsVerticalScrollIndicator={false}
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
              <View style={[styles.statusChip, isUsed ? styles.statusChipUsed : styles.statusChipActive]}>
                <Text style={[styles.statusChipText, isUsed ? { color: COLORS.textMuted } : { color: COLORS.success }]}>
                  {isUsed ? 'SUDAH DIGUNAKAN' : 'TIKET VALID'}
                </Text>
              </View>
            </View>

            <Text style={styles.eventTitle}>{ticket.event_name || 'Konser Musik TIXGOO'}</Text>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{ticket.category_name || 'GENERAL ADMISSION'}</Text>
            </View>
          </View>

          {/* Event Metadata */}
          <View style={styles.metaSection}>
            <View style={styles.metaRow}>
              <Calendar size={15} color={COLORS.primary} style={styles.metaIcon} />
              <View>
                <Text style={styles.metaLabel}>TANGGAL EVENT</Text>
                <Text style={styles.metaVal}>{formatDate(ticket.event_date)}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <MapPin size={15} color={COLORS.primary} style={styles.metaIcon} />
              <View>
                <Text style={styles.metaLabel}>VENUE & LOKASI</Text>
                <Text style={styles.metaVal}>{ticket.venue || 'Venue Konser'}</Text>
              </View>
            </View>

            {ticket.holder_name ? (
              <View style={styles.metaRow}>
                <User size={15} color={COLORS.primary} style={styles.metaIcon} />
                <View>
                  <Text style={styles.metaLabel}>NAMA PENGUNJUNG</Text>
                  <Text style={styles.metaVal}>{ticket.holder_name}</Text>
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
            <Text style={styles.qrHint}>Pindai QR Code di Pintu Masuk</Text>
            <View style={styles.qrBox}>
              <QrCode size={160} color={COLORS.text} strokeWidth={1.5} />
            </View>
            <Text style={styles.codeText}>{ticket.ticket_code}</Text>

            <View style={styles.noticeBox}>
              <ShieldCheck size={16} color={COLORS.success} style={{ marginRight: 6 }} />
              <Text style={styles.noticeText}>
                Kode QR ini unik untuk 1 kali pemindaian check-in masuk venue resmi.
              </Text>
            </View>
          </View>
        </View>

        {/* Back Action */}
        <Button
          title="Kembali ke Tiket Saya"
          onPress={() => router.back()}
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
    backgroundColor: COLORS.background,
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
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.md,
  },
  ticketCardHeader: {
    backgroundColor: COLORS.surface,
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
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  verifiedTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.6,
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  statusChipActive: {
    backgroundColor: COLORS.successBg,
  },
  statusChipUsed: {
    backgroundColor: '#f3f4f6',
  },
  statusChipText: {
    fontSize: 9,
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
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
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
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 0.6,
  },
  metaVal: {
    fontSize: FONT_SIZE.sm,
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
    backgroundColor: COLORS.background,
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
    backgroundColor: COLORS.background,
    marginRight: -12,
  },
  qrSection: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  qrHint: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginBottom: SPACING.md,
  },
  qrBox: {
    padding: SPACING.md,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.xs,
  },
  codeText: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 2,
    marginBottom: SPACING.md,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successBg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    width: '100%',
  },
  noticeText: {
    flex: 1,
    fontSize: 10,
    color: COLORS.success,
    fontWeight: '600',
    lineHeight: 14,
  },
});
