import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import ViewShot, { captureRef, releaseCapture, ViewShotRef } from 'react-native-view-shot';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
} from 'lucide-react-native';
import { eventService } from '../../api/eventService';
import { orderService } from '../../api/orderService';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ETicketPass } from '../../components/tickets/ETicketPass';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { Artist, IssuedTicket } from '../../types';

interface DownloadFeedback {
  type: 'success' | 'error';
  message: string;
}

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const ticketPassRef = useRef<ViewShotRef | null>(null);

  const [ticket, setTicket] = useState<IssuedTicket | null>(null);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [feedback, setFeedback] = useState<DownloadFeedback | null>(null);

  const fetchTicket = useCallback(
    async (silent = false) => {
      if (!id) {
        setLoading(false);
        return;
      }

      try {
        if (!silent) {
          setLoading(true);
        }
        setLoadError(null);

        const res = await orderService.getMyTickets();
        const list: IssuedTicket[] = Array.isArray(res) ? res : [];
        const match =
          list.find((t: IssuedTicket) => t.ticket_code === id || t.id === id) ||
          null;

        setTicket(match);

        if (match?.event_id) {
          const eventArtists = await eventService
            .getEventArtists(match.event_id)
            .catch(() => []);
          setArtists(Array.isArray(eventArtists) ? eventArtists : []);
        } else {
          setArtists([]);
        }
      } catch (err) {
        console.warn('[TicketDetailScreen] Error:', err);
        setLoadError(
          'Gagal memuat detail e-ticket. Periksa koneksi internet Anda lalu coba lagi.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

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

  const ensureGalleryPermission = async (): Promise<boolean> => {
    try {
      // Gunakan writeOnly=true tanpa granular ['photo'] agar tidak meminta izin baca galeri
      // dan tetap kompatibel dengan Scoped Storage di Android / Expo Go.
      let permission = await MediaLibrary.getPermissionsAsync(true);

      if (permission.granted) {
        return true;
      }

      if (permission.canAskAgain) {
        permission = await MediaLibrary.requestPermissionsAsync(true);
        if (permission.granted) {
          return true;
        }
      }

      if (!permission.canAskAgain) {
        Alert.alert(
          'Izin Galeri Dibutuhkan',
          'TixGoo memerlukan izin penyimpanan foto agar e-ticket dapat disimpan ke galeri perangkat Anda. Aktifkan izin melalui Pengaturan.',
          [
            { text: 'Batal', style: 'cancel' },
            {
              text: 'Buka Pengaturan',
              onPress: () => {
                Linking.openSettings().catch(() => {});
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Izin Ditolak',
          'E-Ticket tidak dapat disimpan tanpa izin akses penyimpanan foto.'
        );
      }

      return false;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // Di Android 11+, Scoped Storage (MediaLibrary.Asset.create) dapat menyimpan gambar ke MediaStore
      // meski Expo Go menolak pengecekan izin media-library.
      if (
        Platform.OS === 'android' &&
        (msg.includes('Expo Go') || msg.includes('development build'))
      ) {
        return true;
      }
      throw err;
    }
  };

  const handleDownloadTicket = async () => {
    if (!ticket || downloading) return;

    if (Platform.OS === 'web') {
      const msg =
        'Fitur simpan otomatis ke galeri hanya tersedia di aplikasi perangkat Android atau iOS.';
      setFeedback({ type: 'error', message: msg });
      Alert.alert('Tidak Didukung di Web', msg);
      return;
    }

    setDownloading(true);
    setFeedback(null);
    let capturedUri: string | null = null;

    try {
      const hasPermission = await ensureGalleryPermission();
      if (!hasPermission) {
        setFeedback({
          type: 'error',
          message:
            'Izin penyimpanan foto diperlukan untuk menyimpan e-ticket ke galeri.',
        });
        return;
      }

      if (!ticketPassRef.current) {
        throw new Error('Komponen e-ticket belum siap untuk diambil gambarnya.');
      }

      const safeCode = (ticket.ticket_code || ticket.id || 'ticket').replace(
        /[^a-zA-Z0-9_-]/g,
        ''
      );

      capturedUri = await captureRef(ticketPassRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
        fileName: `TixGoo-${safeCode}`,
      });

      await MediaLibrary.Asset.create(capturedUri);

      setFeedback({
        type: 'success',
        message: 'E-Ticket berhasil disimpan ke galeri foto perangkat Anda.',
      });
      Alert.alert(
        'E-Ticket Tersimpan',
        'E-Ticket resolusi tinggi berhasil disimpan ke galeri foto perangkat Anda.'
      );
    } catch (err) {
      console.warn('[TicketDetailScreen] Download error:', err);
      const errMsg = err instanceof Error ? err.message : '';
      const isLegacyWriteDenied = errMsg.includes('WRITE_EXTERNAL_STORAGE');
      const userMessage = isLegacyWriteDenied
        ? 'Perangkat Android lama membutuhkan izin penyimpanan pada development build untuk menyimpan ke galeri.'
        : 'Gagal menyimpan e-ticket ke galeri. Silakan coba kembali.';
      setFeedback({
        type: 'error',
        message: userMessage,
      });
      Alert.alert('Gagal Mengunduh', userMessage);
    } finally {
      if (capturedUri) {
        try {
          releaseCapture(capturedUri);
        } catch {
          // Abaikan kegagalan pembersihan file sementara
        }
      }
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <LoadingSpinner message="Menyiapkan E-Ticket resmi..." />
      </View>
    );
  }

  if (loadError && !ticket) {
    return (
      <View style={[styles.container, styles.centered]}>
        <EmptyState
          title="Gagal Memuat E-Ticket"
          description={loadError}
          actionTitle="Coba Lagi"
          onActionPress={() => fetchTicket()}
        />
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

  return (
    <View style={styles.container}>
      {/* Compact Header Bar */}
      <View style={[styles.navBar, { paddingTop: insets.top + SPACING.xs }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleSafeBack}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>E-Ticket</Text>
        <View style={styles.navSpacer} />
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
        {/* Snapshot Wrapper for High-Resolution PNG Export */}
        <ViewShot
          ref={ticketPassRef}
          style={styles.captureFrame}
        >
          <ETicketPass
            ticket={ticket}
            fallbackOwnerName={user?.name}
            artists={artists}
          />
        </ViewShot>

        {/* Inline Download Feedback Banner */}
        {feedback && (
          <View
            style={[
              styles.feedbackBanner,
              feedback.type === 'success'
                ? styles.feedbackSuccess
                : styles.feedbackError,
            ]}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2
                size={18}
                color={COLORS.success}
                style={styles.feedbackIcon}
              />
            ) : (
              <AlertCircle
                size={18}
                color={COLORS.danger}
                style={styles.feedbackIcon}
              />
            )}
            <Text
              style={[
                styles.feedbackText,
                feedback.type === 'success'
                  ? styles.feedbackTextSuccess
                  : styles.feedbackTextError,
              ]}
            >
              {feedback.message}
            </Text>
          </View>
        )}

        {/* Primary Download & Navigation Actions */}
        <View style={styles.actionsSection}>
          <Button
            title={
              downloading ? 'Menyimpan E-Ticket...' : 'Download E-Ticket'
            }
            onPress={handleDownloadTicket}
            isLoading={downloading}
            disabled={downloading}
            size="lg"
            icon={<Download size={18} color="#ffffff" />}
          />
          <Text style={styles.downloadHint}>
            Simpan e-ticket sebagai gambar PNG ke galeri HP agar tetap siap
            dipindai saat check-in di venue.
          </Text>

          <Button
            title="Kembali ke Tiket Saya"
            onPress={handleSafeBack}
            variant="outline"
            size="md"
            style={styles.backActionBtn}
          />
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
    fontWeight: '700',
    color: COLORS.text,
  },
  navSpacer: {
    width: 36,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md - 4,
    paddingTop: SPACING.md - 4,
  },
  captureFrame: {
    backgroundColor: COLORS.surface,
    padding: 4,
    borderRadius: RADIUS.xl + 4,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginTop: SPACING.sm,
    marginHorizontal: 4,
  },
  feedbackSuccess: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  feedbackError: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  feedbackIcon: {
    marginRight: SPACING.sm,
  },
  feedbackText: {
    flex: 1,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    lineHeight: 18,
  },
  feedbackTextSuccess: {
    color: COLORS.success,
  },
  feedbackTextError: {
    color: COLORS.danger,
  },
  actionsSection: {
    marginTop: SPACING.md,
    paddingHorizontal: 4,
  },
  downloadHint: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: SPACING.xs + 2,
    paddingHorizontal: SPACING.sm,
  },
  backActionBtn: {
    marginTop: SPACING.md,
  },
});
