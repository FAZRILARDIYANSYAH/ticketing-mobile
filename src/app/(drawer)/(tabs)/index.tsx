import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Header } from '../../../components/common/Header';
import { EventCard } from '../../../components/common/EventCard';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { EmptyState } from '../../../components/common/EmptyState';
import { eventService } from '../../../api/eventService';
import { Event, Banner } from '../../../types';
import { COLORS, SPACING, FONT_SIZE, RADIUS, SHADOWS } from '../../../constants/theme';
import { resolveImageUrl } from '../../../constants/config';
import { Search, Sparkles, TrendingUp, Music2 } from 'lucide-react-native';

const GENRES = ['Semua', 'Pop', 'Rock', 'Jazz', 'EDM', 'Hip Hop', 'Dangdut', 'Indie', 'Metal', 'R&B'];

const FALLBACK_BANNERS: Banner[] = [
  {
    id: 'b1',
    title: 'Experience The Live Sound',
    description: 'Beli tiket konser musik spektakuler idamanmu dengan aman & resmi.',
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=80',
    is_active: true,
  },
  {
    id: 'b2',
    title: 'Festival Musik Terbesar 2026',
    description: 'Nikmati ribuan musisi favorit dalam panggung megah TIXGOO.',
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80',
    is_active: true,
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { width: screenWidth } = useWindowDimensions();

  const [banners, setBanners] = useState<Banner[]>([]);
  const [activeBanner, setActiveBanner] = useState(0);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedGenre, setSelectedGenre] = useState('Semua');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const handleBannerScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!screenWidth) return;
    const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
    if (idx !== activeBanner && idx >= 0 && idx < banners.length) {
      setActiveBanner(idx);
    }
  };

  const loadData = useCallback(async () => {
    try {
      const [bannersRes, eventsRes] = await Promise.all([
        eventService.getActiveBanners().catch(() => []),
        eventService.getEvents().catch(() => []),
      ]);

      const bannerList = Array.isArray(bannersRes) ? bannersRes : (bannersRes as any)?.data || [];
      if (bannerList.length > 0) {
        setBanners(bannerList);
      } else {
        setBanners(FALLBACK_BANNERS);
      }

      const eventList = Array.isArray(eventsRes) ? eventsRes : (eventsRes as any)?.data || [];
      // Hanya tampilkan event yang statusnya published
      const published = eventList.filter((e: Event) => e.status === 'published' || !e.status);
      setEvents(published);
    } catch (err) {
      console.warn('[HomeScreen] Gagal memuat data:', err);
      setBanners(FALLBACK_BANNERS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Filter event sesuai genre
  const filteredEvents = events.filter((e) => {
    if (selectedGenre === 'Semua') return true;
    const g = selectedGenre.toLowerCase();
    return (
      (e.genre || '').toLowerCase() === g ||
      (e.description || '').toLowerCase().includes(g)
    );
  });

  // Trending events (ambil hingga 5 event pertama)
  const trendingEvents = events.slice(0, 5);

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
        {/* Search Bar Shortcut */}
        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.85}
          onPress={() => router.push('/(drawer)/(tabs)/explore')}
        >
          <Search size={18} color={COLORS.textMuted} style={{ marginRight: SPACING.sm }} />
          <Text style={styles.searchPlaceholder}>Cari konser, artis, atau kota impianmu...</Text>
        </TouchableOpacity>

        {/* Hero Banner Carousel */}
        <View style={styles.bannerSection}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleBannerScroll}
            scrollEventThrottle={16}
          >
            {banners.map((banner, index) => {
              const bannerImg = resolveImageUrl(banner.image);
              return (
                <View
                  key={banner.id || index}
                  style={[styles.bannerSlideWrapper, { width: screenWidth }]}
                >
                  <TouchableOpacity
                    style={styles.bannerCard}
                    activeOpacity={0.9}
                    onPress={() => router.push('/(drawer)/(tabs)/explore')}
                  >
                    <Image
                      source={{ uri: bannerImg }}
                      style={styles.bannerImage}
                      resizeMode="cover"
                    />
                    <View style={styles.bannerOverlay}>
                      <View style={styles.bannerTag}>
                        <Sparkles size={11} color="#ffffff" style={{ marginRight: 4 }} />
                        <Text style={styles.bannerTagText}>TIXGOO SPOTLIGHT</Text>
                      </View>
                      <Text style={styles.bannerTitle} numberOfLines={2}>
                        {banner.title}
                      </Text>
                      {banner.description ? (
                        <Text style={styles.bannerDesc} numberOfLines={2}>
                          {banner.description}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>

          {banners.length > 1 && (
            <View style={styles.bannerDotsRow}>
              {banners.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.bannerDot,
                    idx === activeBanner && styles.bannerDotActive,
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        {/* Category / Genre Pills */}
        <View style={styles.genreSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.genreScroll}
          >
            {GENRES.map((g) => {
              const active = selectedGenre === g;
              return (
                <TouchableOpacity
                  key={g}
                  style={[styles.genrePill, active && styles.genrePillActive]}
                  onPress={() => setSelectedGenre(g)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.genrePillText, active && styles.genrePillTextActive]}>
                    {g}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Loading State */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <LoadingSpinner message="Menampilkan konser terbaik untukmu..." />
          </View>
        ) : (
          <>
            {/* Trending Row */}
            {trendingEvents.length > 0 && selectedGenre === 'Semua' ? (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <TrendingUp size={18} color={COLORS.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.sectionTitle}>Lagi Trending</Text>
                  </View>
                  <TouchableOpacity onPress={() => router.push('/(drawer)/(tabs)/explore')}>
                    <Text style={styles.seeAllText}>Lihat Semua</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.trendingScroll}
                >
                  {trendingEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      variant="horizontal"
                      style={styles.trendingCardItem}
                      onPress={() => router.push(`/events/${event.id}`)}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Event Catalog Grid */}
            <View style={styles.sectionContainer}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Music2 size={18} color={COLORS.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.sectionTitle}>
                    {selectedGenre === 'Semua' ? 'Jelajahi Semua Konser' : `Konser ${selectedGenre}`}
                  </Text>
                </View>
                <Text style={styles.eventCount}>{filteredEvents.length} Event</Text>
              </View>

              {filteredEvents.length === 0 ? (
                <EmptyState
                  title="Belum Ada Konser"
                  description={`Saat ini belum ada event untuk kategori ${selectedGenre}.`}
                  actionTitle="Tampilkan Semua Kategori"
                  onActionPress={() => setSelectedGenre('Semua')}
                />
              ) : (
                filteredEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    variant="vertical"
                    onPress={() => router.push(`/events/${event.id}`)}
                  />
                ))
              )}
            </View>
          </>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xl * 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.xs,
  },
  searchPlaceholder: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
  },
  bannerSection: {
    marginBottom: SPACING.lg,
  },
  bannerSlideWrapper: {
    paddingHorizontal: SPACING.lg,
  },
  bannerCard: {
    width: '100%',
    height: 172,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: COLORS.surfaceLight,
    ...SHADOWS.sm,
  },
  bannerDotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.sm + 2,
  },
  bannerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.slate200,
  },
  bannerDotActive: {
    width: 20,
    backgroundColor: COLORS.primary,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: 'rgba(17, 29, 94, 0.45)',
    padding: SPACING.md,
    justifyContent: 'flex-end',
  },
  bannerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(30, 80, 255, 0.85)',
    paddingHorizontal: SPACING.xs + 2,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    marginBottom: 6,
  },
  bannerTagText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  bannerTitle: {
    fontSize: FONT_SIZE.base + 1,
    fontWeight: '800',
    color: '#ffffff',
    lineHeight: 22,
    marginBottom: 2,
  },
  bannerDesc: {
    fontSize: FONT_SIZE.xs,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 16,
  },
  genreSection: {
    marginBottom: SPACING.lg + 2,
  },
  genreScroll: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  genrePill: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 1,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  genrePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  genrePillText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  genrePillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  loadingContainer: {
    paddingVertical: SPACING.xl * 2,
  },
  sectionContainer: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  seeAllText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.primary,
  },
  eventCount: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  trendingScroll: {
    gap: SPACING.md,
    paddingRight: SPACING.md,
  },
  trendingCardItem: {
    marginRight: 2,
  },
});
