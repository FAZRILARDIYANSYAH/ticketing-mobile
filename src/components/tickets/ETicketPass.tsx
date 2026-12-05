import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Platform,
} from 'react-native';
import {
  Calendar,
  Clock,
  MapPin,
  Mic2,
  QrCode,
  User,
} from 'lucide-react-native';
import { Artist, IssuedTicket } from '../../types';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { resolveImageUrl } from '../../constants/config';
import { formatDate, formatTime } from '../../utils/date';

interface ETicketPassProps {
  ticket: IssuedTicket;
  fallbackOwnerName?: string;
  artists?: Artist[];
}

export const ETicketPass: React.FC<ETicketPassProps> = ({
  ticket,
  fallbackOwnerName,
  artists = [],
}) => {
  const [posterFailed, setPosterFailed] = useState(false);

  const isUsed = ticket.status === 'used';
  const isExpired = ticket.status === 'expired';
  const isCancelled = ticket.status === 'cancelled';
  const isInactive = isUsed || isExpired || isCancelled;

  const statusConfig = isUsed
    ? {
        label: 'SUDAH DIGUNAKAN',
        bg: COLORS.slate100,
        border: COLORS.border,
        text: COLORS.textMuted,
        dot: COLORS.textSubtle,
      }
    : isExpired
    ? {
        label: 'KEDALUWARSA',
        bg: COLORS.dangerBg,
        border: COLORS.dangerBorder,
        text: COLORS.danger,
        dot: COLORS.danger,
      }
    : isCancelled
    ? {
        label: 'DIBATALKAN',
        bg: COLORS.dangerBg,
        border: COLORS.dangerBorder,
        text: COLORS.danger,
        dot: COLORS.danger,
      }
    : {
        label: 'PAID · VALID',
        bg: COLORS.successBg,
        border: COLORS.successBorder,
        text: COLORS.success,
        dot: COLORS.success,
      };

  const eventTitle = ticket.event_name || 'Konser Musik Live';
  const categoryLabel =
    ticket.ticket_category || ticket.category_name || 'Tiket Masuk';
  const ownerName =
    ticket.owner_name ||
    ticket.holder_name ||
    fallbackOwnerName ||
    'Pemegang Tiket';
  const venueLabel = ticket.venue
    ? ticket.city
      ? `${ticket.venue}, ${ticket.city}`
      : ticket.venue
    : ticket.city || 'Venue Konser';
  const dateLabel = formatDate(ticket.event_date);
  const timeLabel = ticket.event_time
    ? `${formatTime(ticket.event_time)} WIB`
    : 'Sesuai jadwal acara';
  const artistNames = artists
    .map((a) => a.name)
    .filter(Boolean)
    .join(', ');

  const rawPoster = ticket.poster || ticket.event_poster;
  const posterUri = posterFailed
    ? resolveImageUrl(null)
    : resolveImageUrl(rawPoster);

  const hasBackendQr = Boolean(
    ticket.qr_code && ticket.qr_code.startsWith('data:image')
  );

  return (
    <View style={styles.captureFrame} collapsable={false}>
      <View style={styles.ticketCard}>
        {/* A. Ticket Header */}
        <View style={styles.header}>
          <View style={styles.brandGroup}>
            <Image
              source={require('../../../assets/images/logo-tix.png')}
              style={styles.brandLogo}
              resizeMode="contain"
              fadeDuration={0}
            />
            <View style={styles.brandDivider} />
            <Text style={styles.brandTag}>E-TICKET</Text>
          </View>

          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: statusConfig.bg,
                borderColor: statusConfig.border,
              },
            ]}
          >
            <View
              style={[styles.statusDot, { backgroundColor: statusConfig.dot }]}
            />
            <Text style={[styles.statusText, { color: statusConfig.text }]}>
              {statusConfig.label}
            </Text>
          </View>
        </View>

        {/* B. Event Information */}
        <View style={styles.eventSection}>
          <View style={styles.posterContainer}>
            <Image
              source={{ uri: posterUri }}
              style={styles.posterImage}
              resizeMode="cover"
              fadeDuration={0}
              onError={() => setPosterFailed(true)}
            />
          </View>

          <View style={styles.titleBlock}>
            <View style={styles.categoryChip}>
              <Text style={styles.categoryText} numberOfLines={1}>
                {categoryLabel.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.eventName}>{eventTitle}</Text>
            {artistNames ? (
              <View style={styles.artistRow}>
                <Mic2 size={13} color={COLORS.textMuted} style={styles.artistIcon} />
                <Text style={styles.artistText} numberOfLines={2}>
                  {artistNames}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Structured Info Grid */}
          <View style={styles.infoGrid}>
            <View style={styles.infoRowTwoCol}>
              <View style={styles.infoCell}>
                <View style={styles.infoLabelRow}>
                  <Calendar size={12} color={COLORS.textMuted} />
                  <Text style={styles.infoLabel}>TANGGAL</Text>
                </View>
                <Text style={styles.infoValue}>{dateLabel}</Text>
              </View>

              <View style={styles.infoCellDivider} />

              <View style={styles.infoCell}>
                <View style={styles.infoLabelRow}>
                  <Clock size={12} color={COLORS.textMuted} />
                  <Text style={styles.infoLabel}>WAKTU</Text>
                </View>
                <Text style={styles.infoValue}>{timeLabel}</Text>
              </View>
            </View>

            <View style={styles.infoDivider} />

            <View style={styles.infoBlock}>
              <View style={styles.infoLabelRow}>
                <MapPin size={12} color={COLORS.textMuted} />
                <Text style={styles.infoLabel}>LOKASI &amp; VENUE</Text>
              </View>
              <Text style={styles.infoValue}>{venueLabel}</Text>
            </View>

            <View style={styles.infoDivider} />

            <View style={styles.infoRowTwoCol}>
              <View style={styles.infoCell}>
                <View style={styles.infoLabelRow}>
                  <User size={12} color={COLORS.textMuted} />
                  <Text style={styles.infoLabel}>PEMILIK TIKET</Text>
                </View>
                <Text style={styles.infoValue} numberOfLines={1}>
                  {ownerName}
                </Text>
              </View>

              {ticket.invoice_code ? (
                <>
                  <View style={styles.infoCellDivider} />
                  <View style={styles.infoCell}>
                    <Text style={styles.infoLabel}>INVOICE</Text>
                    <Text style={styles.infoValueMono} numberOfLines={1}>
                      {ticket.invoice_code}
                    </Text>
                  </View>
                </>
              ) : null}
            </View>
          </View>
        </View>

        {/* Minimalist Ticket Perforation */}
        <View style={styles.perforationRow}>
          <View style={styles.notchLeft} />
          <View style={styles.dashedLine} />
          <View style={styles.notchRight} />
        </View>

        {/* C. Ticket Code & QR Focus */}
        <View style={styles.qrSection}>
          <Text style={styles.qrInstruction}>
            {isUsed
              ? 'Tiket telah digunakan untuk check-in di lokasi'
              : 'Pindai QR Code ini kepada petugas di pintu masuk'}
          </Text>

          <View style={[styles.qrFrame, isInactive && styles.qrFrameInactive]}>
            {hasBackendQr ? (
              <Image
                source={{ uri: ticket.qr_code }}
                style={styles.qrImage}
                resizeMode="contain"
                fadeDuration={0}
              />
            ) : (
              <View style={styles.qrUnavailable}>
                <QrCode size={120} color={COLORS.textMuted} strokeWidth={1.5} />
                <Text style={styles.qrUnavailableText}>
                  QR Code tidak tersedia, gunakan kode tiket di bawah
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.ticketCodeCaption}>KODE TIKET</Text>
          <View style={styles.ticketCodeBox}>
            <Text style={styles.ticketCodeValue} selectable>
              {ticket.ticket_code}
            </Text>
          </View>
        </View>

        {/* D. Ticket Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerTerms}>
            Satu kode QR hanya berlaku untuk 1 (satu) kali check-in. Jaga kerahasiaan kode tiket Anda dan jangan bagikan kepada pihak yang tidak berkepentingan.
          </Text>
          <View style={styles.footerBrandRow}>
            <Text style={styles.footerBrandText}>TixGoo Official Digital Ticket</Text>
            <Text style={styles.footerIdText} numberOfLines={1}>
              #{ticket.id?.slice(0, 8).toUpperCase() || ticket.ticket_code}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  captureFrame: {
    backgroundColor: COLORS.slate50,
    padding: 4,
    borderRadius: RADIUS.xl + 4,
  },
  ticketCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogo: {
    width: 76,
    height: 22,
  },
  brandDivider: {
    width: 1,
    height: 14,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.sm,
  },
  brandTag: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  eventSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  posterContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: COLORS.slate100,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.md,
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  titleBlock: {
    marginBottom: SPACING.md,
  },
  categoryChip: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.xs,
    marginBottom: SPACING.xs + 2,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  eventName: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 25,
    letterSpacing: -0.2,
  },
  artistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  artistIcon: {
    marginRight: 6,
  },
  artistText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  infoGrid: {
    backgroundColor: COLORS.slate50,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.md,
  },
  infoRowTwoCol: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoCell: {
    flex: 1,
  },
  infoCellDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.md,
  },
  infoBlock: {
    width: '100%',
  },
  infoDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.sm + 2,
  },
  infoLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 18,
  },
  infoValueMono: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    marginTop: 2,
  },
  perforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    backgroundColor: '#ffffff',
  },
  notchLeft: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: -11,
  },
  dashedLine: {
    flex: 1,
    height: 1,
    borderTopWidth: 1.5,
    borderColor: COLORS.slate200,
    borderStyle: 'dashed',
    marginHorizontal: SPACING.sm,
  },
  notchRight: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: -11,
  },
  qrSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.lg,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  qrInstruction: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  qrFrame: {
    padding: 14,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  qrFrameInactive: {
    opacity: 0.45,
  },
  qrImage: {
    width: 212,
    height: 212,
  },
  qrUnavailable: {
    width: 212,
    height: 212,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  qrUnavailableText: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  ticketCodeCaption: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSubtle,
    letterSpacing: 1,
    marginBottom: 4,
  },
  ticketCodeBox: {
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xs + 3,
  },
  ticketCodeValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1.4,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  footer: {
    backgroundColor: COLORS.slate50,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  footerTerms: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  footerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.xs + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  footerBrandText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSubtle,
    letterSpacing: 0.3,
  },
  footerIdText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSubtle,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
});

export default ETicketPass;
