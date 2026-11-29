import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Header } from '../../../components/common/Header';
import { EventCard } from '../../../components/common/EventCard';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { EmptyState } from '../../../components/common/EmptyState';
import { eventService } from '../../../api/eventService';
import { Event } from '../../../types';
import { COLORS, SPACING, FONT_SIZE, RADIUS, SHADOWS } from '../../../constants/theme';
import { Search, X, MapPin, SlidersHorizontal } from 'lucide-react-native';

const CITIES = ['Semua Kota', 'Jakarta', 'Bandung', 'Surabaya', 'Bali', 'Yogyakarta', 'Medan'];
const GENRES = ['Semua Genre', 'Pop', 'Rock', 'Jazz', 'EDM', 'Festival', 'Indie'];

export default function ExploreScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('Semua Kota');
  const [selectedGenre, setSelectedGenre] = useState('Semua Genre');
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (search.trim()) params.search = search.trim();
      if (selectedCity !== 'Semua Kota') params.city = selectedCity;
      if (selectedGenre !== 'Semua Genre') params.genre = selectedGenre;

      const res = await eventService.getEvents(params);
      const list = Array.isArray(res) ? res : (res as any)?.data || [];
      const published = list.filter((e: Event) => e.status === 'published' || !e.status);
      setEvents(published);
    } catch (err) {
      console.warn('[ExploreScreen] Gagal memuat event:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, selectedCity, selectedGenre]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 350);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchEvents();
  };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCity('Semua Kota');
    setSelectedGenre('Semua Genre');
  };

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
        {/* Search Input Box */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputRow}>
            <Search size={18} color={COLORS.textMuted} style={styles.searchIcon} />
            <TextInput
              style={styles.input}
              placeholder="Cari konser, artis, atau lokasi..."
              placeholderTextColor={COLORS.textMuted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            {search.length > 0 ? (
              <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* City Filter Pills */}
        <View style={styles.filterSection}>
          <View style={styles.filterHeaderRow}>
            <MapPin size={13} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.filterLabel}>KOTA VENUE</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScroll}>
            {CITIES.map((city) => {
              const active = selectedCity === city;
              return (
                <TouchableOpacity
                  key={city}
                  style={[styles.pill, active && styles.pillActive]}
                  onPress={() => setSelectedCity(city)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>{city}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Genre Filter Pills */}
        <View style={styles.filterSection}>
          <View style={styles.filterHeaderRow}>
            <SlidersHorizontal size={13} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.filterLabel}>GENRE MUSIK</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScroll}>
            {GENRES.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <TouchableOpacity
                  key={genre}
                  style={[styles.pill, active && styles.pillActive]}
                  onPress={() => setSelectedGenre(genre)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>{genre}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Results Header */}
        <View style={styles.resultHeader}>
          <Text style={styles.resultTitle}>Hasil Pencarian</Text>
          <Text style={styles.resultBadge}>{events.length} Ditemukan</Text>
        </View>

        {/* Event List / Loading / Empty */}
        <View style={styles.listContainer}>
          {loading ? (
            <LoadingSpinner message="Mencari konser..." />
          ) : events.length === 0 ? (
            <EmptyState
              title="Konser Tidak Ditemukan"
              description="Tidak ada konser yang cocok dengan kata kunci atau filter yang Anda pilih."
              actionTitle="Reset Semua Filter"
              onActionPress={handleResetFilters}
            />
          ) : (
            events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                variant="vertical"
                onPress={() => router.push(`/events/${event.id}`)}
              />
            ))
          )}
        </View>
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
  searchContainer: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    height: 48,
    ...SHADOWS.xs,
  },
  searchIcon: {
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    color: COLORS.text,
    paddingVertical: 0,
  },
  filterSection: {
    marginBottom: SPACING.xs + 4,
  },
  filterHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    marginBottom: 6,
  },
  filterLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 0.8,
  },
  pillsScroll: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs + 2,
  },
  pill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pillText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  pillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  resultTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  resultBadge: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  listContainer: {
    paddingHorizontal: SPACING.md,
  },
});
