import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Ticket,
  ShieldCheck,
  Plus,
  Minus,
  Sparkles,
} from 'lucide-react-native';
import { eventService } from '../../api/eventService';
import { Event, TicketCategory, Artist } from '../../types';
import { COLORS, SPACING, FONT_SIZE, RADIUS, SHADOWS } from '../../constants/theme';
import { resolveImageUrl } from '../../constants/config';
import { formatRupiah } from '../../utils/currency';
import { formatDate, formatTime } from '../../utils/date';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../contexts/AuthContext';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Booking selection
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'info' | 'artists' | 'tickets'>('tickets');

  const fetchEventData = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [eventRes, catRes, artistRes] = await Promise.all([
        eventService.getEventById(id),
        eventService.getTicketCategories(id).catch(() => []),
        eventService.getEventArtists(id).catch(() => []),
      ]);

      setEvent(eventRes);

      const cats = Array.isArray(catRes) ? catRes : (catRes as any)?.data || [];
      setCategories(cats);
      if (cats.length > 0) {
        setSelectedCategoryId(cats[0].id);
      }

      const arts = Array.isArray(artistRes) ? artistRes : (artistRes as any)?.data || [];
      setArtists(arts);
    } catch (err: any) {
      console.warn('[EventDetailScreen] Error fetching:', err);
      setError(err.message || 'Gagal memuat detail event.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEventData();
  }, [fetchEventData]);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const totalPrice = selectedCategory ? Number(selectedCategory.price) * quantity : 0;
  const maxQuota = selectedCategory
    ? Number(selectedCategory.stock ?? selectedCategory.quota ?? 10) || 10
    : 10;

  const handleSafeBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/(tabs)' as any);
    }
  };

  const handleProceedToCheckout = () => {
    if (!selectedCategory) {
      Alert.alert('Pilih Tiket', 'Silakan pilih kategori tiket terlebih dahulu.');
      return;
    }
    if (!isAuthenticated) {
      Alert.alert(
        'Login Diperlukan',
        'Silakan masuk ke akun TIXGOO Anda untuk melanjutkan pemesanan tiket.',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Masuk / Daftar',
            onPress: () => router.push('/(auth)/login' as any),
          },
        ]
      );
      return;
    }

    router.push({
      pathname: '/checkout/[id]',
      params: {
        id: id as string,
        categoryId: selectedCategory.id,
        qty: quantity.toString(),
      },
    } as any);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <LoadingSpinner message="Memuat informasi konser..." />
      </View>
    );
  }

  if (error || !event) {
    return (
      <View style={[styles.container, styles.centered]}>
        <EmptyState
          title="Event Tidak Ditemukan"
          description={error || 'Konser yang Anda cari mungkin telah berakhir atau dihapus.'}
          actionTitle="Kembali ke Beranda"
          onActionPress={handleSafeBack}
        />
      </View>
    );
  }

  const posterUri = resolveImageUrl(event.poster);
  const formattedDate = formatDate(event.event_date);
  const formattedTime = formatTime(event.event_time);

  return (
    <View style={styles.container}>
      {/* Top Floating App Bar */}
      <View style={[styles.navBar, { paddingTop: insets.top + SPACING.xs }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleSafeBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle} numberOfLines={1}>
          {event.name}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 110 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Event Poster Card */}
        <View style={styles.posterSection}>
          <View style={styles.posterWrapper}>
            <Image source={{ uri: posterUri }} style={styles.posterImage} resizeMode="cover" />
            {event.genre ? (
              <View style={styles.genreBadge}>
                <Text style={styles.genreBadgeText}>{event.genre}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Event Title & Organizer */}
        <View style={styles.headerInfoSection}>
          <View style={styles.verifiedRow}>
            <Sparkles size={13} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.verifiedText}>OFFICIAL TIXGOO CONCERT</Text>
          </View>
          <Text style={styles.eventHeadline}>{event.name}</Text>
          {event.organizer_name ? (
            <Text style={styles.organizerText}>Diselenggarakan oleh: {event.organizer_name}</Text>
          ) : null}
        </View>

        {/* Schedule & Venue Metadata */}
        <View style={styles.metaCardsContainer}>
          <View style={styles.metaCard}>
            <View style={styles.metaIconBox}>
              <Calendar size={18} color={COLORS.primary} />
            </View>
            <View style={styles.metaCardContent}>
              <Text style={styles.metaCardLabel}>TANGGAL KONSER</Text>
              <Text style={styles.metaCardValue}>{formattedDate || 'Segera Diumumkan'}</Text>
            </View>
          </View>

          {formattedTime ? (
            <View style={styles.metaCard}>
              <View style={styles.metaIconBox}>
                <Clock size={18} color={COLORS.primary} />
              </View>
              <View style={styles.metaCardContent}>
                <Text style={styles.metaCardLabel}>WAKTU SHOW</Text>
                <Text style={styles.metaCardValue}>{formattedTime} WIB</Text>
              </View>
            </View>
          ) : null}

          <View style={styles.metaCard}>
            <View style={styles.metaIconBox}>
              <MapPin size={18} color={COLORS.primary} />
            </View>
            <View style={styles.metaCardContent}>
              <Text style={styles.metaCardLabel}>LOKASI & VENUE</Text>
              <Text style={styles.metaCardValue}>
                {event.venue || 'Venue TBA'}{event.city ? `, ${event.city}` : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Navigation Tabs (Kategori Tiket, Line-Up, Tentang) */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'tickets' && styles.tabItemActive]}
            onPress={() => setActiveTab('tickets')}
          >
            <Text style={[styles.tabText, activeTab === 'tickets' && styles.tabTextActive]}>
              Tiket ({categories.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'artists' && styles.tabItemActive]}
            onPress={() => setActiveTab('artists')}
          >
            <Text style={[styles.tabText, activeTab === 'artists' && styles.tabTextActive]}>
              Artis ({artists.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'info' && styles.tabItemActive]}
            onPress={() => setActiveTab('info')}
          >
            <Text style={[styles.tabText, activeTab === 'info' && styles.tabTextActive]}>
              Tentang
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === 'tickets' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionHeading}>Pilih Kategori Tiket</Text>

            {categories.length === 0 ? (
              <EmptyState
                title="Tiket Belum Tersedia"
                description="Kategori tiket untuk konser ini belum dibuka oleh pihak promotor."
              />
            ) : (
              categories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                const remainingStock = Number(cat.stock ?? cat.quota ?? 0);
                const isSoldOut = remainingStock <= 0;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryCard,
                      isSelected && styles.categoryCardSelected,
                      isSoldOut && styles.categoryCardDisabled,
                    ]}
                    activeOpacity={isSoldOut ? 1 : 0.85}
                    onPress={() => !isSoldOut && setSelectedCategoryId(cat.id)}
                  >
                    <View style={styles.catTopRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.catName}>{cat.name}</Text>
                        <Text style={styles.catPrice}>{formatRupiah(cat.price)}</Text>
                      </View>
                      <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                        {isSelected ? <View style={styles.radioDot} /> : null}
                      </View>
                    </View>

                    {cat.description ? (
                      <Text style={styles.catDesc} numberOfLines={2}>
                        {cat.description}
                      </Text>
                    ) : null}

                    <View style={styles.catFooter}>
                      <Text
                        style={[
                          styles.catQuotaText,
                          isSoldOut ? { color: COLORS.danger } : { color: COLORS.success },
                        ]}
                      >
                        {isSoldOut ? 'Tiket Habis (Sold Out)' : `Sisa Kuota: ${remainingStock} tiket`}
                      </Text>
                      {cat.is_bundling ? (
                        <View style={styles.bundlingBadge}>
                          <Text style={styles.bundlingBadgeText}>
                            Bundling {cat.bundling_qty || 1} Tiket
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            {/* Quantity Selector */}
            {selectedCategory && (
              <View style={styles.quantitySection}>
                <View>
                  <Text style={styles.quantityLabel}>Jumlah Tiket</Text>
                  <Text style={styles.quantitySub}>Maksimal {Math.min(maxQuota, 5)} tiket per order</Text>
                </View>

                <View style={styles.counterRow}>
                  <TouchableOpacity
                    style={[styles.counterBtn, quantity <= 1 && styles.counterBtnDisabled]}
                    onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                  >
                    <Minus size={16} color={quantity <= 1 ? COLORS.textSubtle : COLORS.text} />
                  </TouchableOpacity>

                  <Text style={styles.counterValue}>{quantity}</Text>

                  <TouchableOpacity
                    style={[
                      styles.counterBtn,
                      quantity >= Math.min(maxQuota, 5) && styles.counterBtnDisabled,
                    ]}
                    onPress={() => setQuantity((q) => Math.min(Math.min(maxQuota, 5), q + 1))}
                    disabled={quantity >= Math.min(maxQuota, 5)}
                  >
                    <Plus
                      size={16}
                      color={quantity >= Math.min(maxQuota, 5) ? COLORS.textSubtle : COLORS.text}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {activeTab === 'artists' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionHeading}>Bintang Tamu & Line-Up</Text>
            {artists.length === 0 ? (
              <EmptyState
                title="Line-Up Segera Diumumkan"
                description="Daftar artis untuk konser ini akan segera dirilis oleh promotor."
              />
            ) : (
              <View style={styles.artistsGrid}>
                {artists.map((artist) => {
                  const artistImg = resolveImageUrl(artist.photo || artist.image_url);
                  return (
                    <View key={artist.id} style={styles.artistCard}>
                      <Image
                        source={{ uri: artistImg }}
                        style={styles.artistAvatar}
                        resizeMode="cover"
                      />
                      <Text style={styles.artistName} numberOfLines={1}>
                        {artist.name}
                      </Text>
                      {artist.genre || artist.role ? (
                        <Text style={styles.artistRole} numberOfLines={1}>
                          {artist.genre || artist.role}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {activeTab === 'info' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionHeading}>Deskripsi Konser</Text>
            <Text style={styles.eventDescription}>
              {event.description ||
                'Tidak ada deskripsi detail untuk konser ini. Pastikan Anda membaca syarat dan ketentuan venue sebelum hadir.'}
            </Text>

            <View style={styles.securityBox}>
              <ShieldCheck size={20} color={COLORS.success} style={{ marginRight: SPACING.sm }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.securityTitle}>Jaminan Tiket 100% Resmi</Text>
                <Text style={styles.securityDesc}>
                  Seluruh E-Ticket yang dibeli melalui TIXGOO diterbitkan langsung oleh promotor resmi dengan kode unik QR Code terverifikasi.
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Booking Bar */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + SPACING.xs }]}>
        <View style={styles.priceSummary}>
          <Text style={styles.bottomPriceLabel}>Total Pembayaran</Text>
          <Text style={styles.bottomPriceValue}>
            {selectedCategory ? formatRupiah(totalPrice) : 'Pilih Tiket'}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.checkoutBtn, !selectedCategory && styles.checkoutBtnDisabled]}
          onPress={handleProceedToCheckout}
          activeOpacity={0.85}
          disabled={!selectedCategory}
        >
          <Ticket size={18} color="#ffffff" style={{ marginRight: 6 }} />
          <Text style={styles.checkoutBtnText}>Beli Tiket Sekarang</Text>
        </TouchableOpacity>
      </View>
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
    zIndex: 10,
  },
  backButton: {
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
    flex: 1,
    textAlign: 'center',
    marginHorizontal: SPACING.sm,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: SPACING.md,
  },
  posterSection: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  posterWrapper: {
    width: '100%',
    height: 230,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: COLORS.surfaceLight,
    ...SHADOWS.md,
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  genreBadge: {
    position: 'absolute',
    top: SPACING.sm,
    left: SPACING.sm,
    backgroundColor: 'rgba(17, 29, 94, 0.85)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  genreBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  headerInfoSection: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.8,
  },
  eventHeadline: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 28,
    marginBottom: 4,
  },
  organizerText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  metaCardsContainer: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs + 2,
    marginBottom: SPACING.lg,
  },
  metaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: SPACING.sm + 4,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.xs,
  },
  metaIconBox: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  metaCardContent: {
    flex: 1,
  },
  metaCardLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 0.6,
  },
  metaCardValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: '#ffffff',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  tabItem: {
    paddingVertical: SPACING.sm + 4,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginRight: SPACING.xs,
  },
  tabItemActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  tabContent: {
    paddingHorizontal: SPACING.md,
  },
  sectionHeading: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  categoryCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.xs,
  },
  categoryCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#fbfdff',
  },
  categoryCardDisabled: {
    opacity: 0.5,
    backgroundColor: COLORS.surfaceLight,
  },
  catTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  catName: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  catPrice: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: COLORS.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  catDesc: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    lineHeight: 18,
    marginTop: 4,
  },
  catFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  catQuotaText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bundlingBadge: {
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  bundlingBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.accent,
  },
  quantitySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginTop: SPACING.xs,
    marginBottom: SPACING.lg,
    ...SHADOWS.xs,
  },
  quantityLabel: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  quantitySub: {
    fontSize: 11,
    color: COLORS.textSubtle,
    marginTop: 2,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnDisabled: {
    opacity: 0.4,
  },
  counterValue: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
    minWidth: 36,
    textAlign: 'center',
  },
  artistsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  artistCard: {
    width: '47%',
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.xs,
  },
  artistAvatar: {
    width: 68,
    height: 68,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.surfaceLight,
  },
  artistName: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  artistRole: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  eventDescription: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.text,
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  securityBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
  },
  securityTitle: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '800',
    color: COLORS.success,
    marginBottom: 2,
  },
  securityDesc: {
    fontSize: 11,
    color: COLORS.text,
    lineHeight: 16,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    ...SHADOWS.lg,
  },
  priceSummary: {
    flex: 1,
    marginRight: SPACING.md,
  },
  bottomPriceLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  bottomPriceValue: {
    fontSize: FONT_SIZE.base + 2,
    fontWeight: '900',
    color: COLORS.primary,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm + 4,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
    ...SHADOWS.sm,
  },
  checkoutBtnDisabled: {
    backgroundColor: COLORS.textSubtle,
    opacity: 0.6,
  },
  checkoutBtnText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '800',
    color: '#ffffff',
  },
});
