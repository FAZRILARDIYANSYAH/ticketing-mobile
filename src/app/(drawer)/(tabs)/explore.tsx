import React, { useEffect, useState, useCallback, useMemo } from 'react';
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
import { FilterDropdown, DropdownOption } from '../../../components/common/FilterDropdown';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { EmptyState } from '../../../components/common/EmptyState';
import { eventService } from '../../../api/eventService';
import { Event } from '../../../types';
import { COLORS, SPACING, FONT_SIZE, RADIUS, SHADOWS } from '../../../constants/theme';
import { Search, X, MapPin, Music2 } from 'lucide-react-native';

const ALL_CITIES = 'Semua Kota';
const ALL_GENRES = 'Semua';

// Daftar kota sesuai frontend web (Navbar.tsx)
const WEB_CITIES: string[] = [
  // Sumatera
  'Banda Aceh', 'Langsa', 'Lhokseumawe', 'Sabang', 'Subulussalam',
  'Binjai', 'Gunungsitoli', 'Medan', 'Padangsidimpuan', 'Pematangsiantar', 'Sibolga', 'Tanjungbalai', 'Tebing Tinggi',
  'Bukittinggi', 'Padang', 'Padang Panjang', 'Pariaman', 'Payakumbuh', 'Sawahlunto', 'Solok',
  'Dumai', 'Pekanbaru', 'Batam', 'Tanjungpinang', 'Jambi', 'Sungai Penuh',
  'Lubuklinggau', 'Pagar Alam', 'Palembang', 'Prabumulih', 'Bengkulu',
  'Bandar Lampung', 'Metro', 'Pangkalpinang',
  // Jawa
  'Jakarta', 'Cilegon', 'Serang', 'Tangerang', 'Tangerang Selatan',
  'Bandung', 'Banjar', 'Bekasi', 'Bogor', 'Cimahi', 'Cirebon', 'Depok', 'Sukabumi', 'Tasikmalaya',
  'Magelang', 'Pekalongan', 'Salatiga', 'Semarang', 'Surakarta', 'Tegal', 'Yogyakarta',
  'Batu', 'Blitar', 'Kediri', 'Madiun', 'Malang', 'Mojokerto', 'Pasuruan', 'Probolinggo', 'Surabaya',
  // Bali & Nusa Tenggara
  'Bali', 'Denpasar', 'Bima', 'Mataram', 'Kupang',
  // Kalimantan
  'Pontianak', 'Singkawang', 'Palangka Raya', 'Banjarbaru', 'Banjarmasin',
  'Balikpapan', 'Bontang', 'Samarinda', 'Tarakan',
  // Sulawesi
  'Bitung', 'Kotamobagu', 'Manado', 'Tomohon', 'Palu',
  'Makassar', 'Palopo', 'Parepare', 'Baubau', 'Kendari', 'Gorontalo',
  // Maluku & Papua
  'Ambon', 'Tual', 'Ternate', 'Tidore Kepulauan', 'Jayapura', 'Sorong',
].sort((a, b) => a.localeCompare(b));

const CITY_OPTIONS: DropdownOption[] = [
  { label: 'Semua Kota', value: ALL_CITIES },
  ...WEB_CITIES.map((c) => ({ label: c, value: c })),
];

// Daftar genre sesuai frontend web (EventGridSection.tsx)
const GENRE_OPTIONS: DropdownOption[] = [
  { label: 'Semua Genre', value: ALL_GENRES },
  { label: 'Pop', value: 'Pop' },
  { label: 'Rock', value: 'Rock' },
  { label: 'Jazz', value: 'Jazz' },
  { label: 'EDM', value: 'EDM' },
  { label: 'Hip Hop', value: 'Hip Hop' },
  { label: 'Dangdut', value: 'Dangdut' },
  { label: 'Indie', value: 'Indie' },
  { label: 'Metal', value: 'Metal' },
  { label: 'R&B', value: 'R&B' },
];

export default function ExploreScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState(ALL_CITIES);
  const [selectedGenre, setSelectedGenre] = useState(ALL_GENRES);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (search.trim()) params.search = search.trim();
      if (selectedCity !== ALL_CITIES) params.city = selectedCity;

      const res = await eventService.getEvents(params);
      const list = Array.isArray(res) ? res : (res as any)?.data || [];

      const q = search.trim().toLowerCase();
      const filtered = list.filter((e: Event) => {
        if (e.status && e.status !== 'published') return false;

        if (selectedCity !== ALL_CITIES) {
          const eventCity = (e.city ?? '').toLowerCase();
          if (!eventCity.includes(selectedCity.toLowerCase())) return false;
        }

        if (selectedGenre !== ALL_GENRES) {
          const g = selectedGenre.toLowerCase();
          const matchGenreField = (e.genre ?? '').toLowerCase() === g;
          const matchDesc = (e.description ?? '').toLowerCase().includes(g);
          const matchName = (e.name ?? '').toLowerCase().includes(g);
          if (!matchGenreField && !matchDesc && !matchName) return false;
        }

        if (q) {
          const haystack = [e.name, e.venue, e.city, e.organizer_name]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }

        return true;
      });

      setEvents(filtered);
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

  const hasActiveFilter = useMemo(
    () =>
      selectedCity !== ALL_CITIES ||
      selectedGenre !== ALL_GENRES ||
      search.trim() !== '',
    [selectedCity, selectedGenre, search]
  );

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCity(ALL_CITIES);
    setSelectedGenre(ALL_GENRES);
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
              placeholder="Cari event, artis, venue..."
              placeholderTextColor={COLORS.textMuted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            {search.length > 0 ? (
              <TouchableOpacity
                onPress={() => setSearch('')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Dropdown Filters Row (Kota Venue & Genre Musik) */}
        <View style={styles.dropdownRow}>
          <FilterDropdown
            label="Kota Venue"
            value={selectedCity}
            options={CITY_OPTIONS}
            onSelect={setSelectedCity}
            searchable
            searchPlaceholder="Cari nama kota..."
            isDefaultValue={selectedCity === ALL_CITIES}
            icon={
              <MapPin
                size={16}
                color={
                  selectedCity !== ALL_CITIES ? COLORS.primary : COLORS.textMuted
                }
              />
            }
          />

          <FilterDropdown
            label="Genre Musik"
            value={selectedGenre}
            options={GENRE_OPTIONS}
            onSelect={setSelectedGenre}
            isDefaultValue={selectedGenre === ALL_GENRES}
            icon={
              <Music2
                size={16}
                color={
                  selectedGenre !== ALL_GENRES ? COLORS.primary : COLORS.textMuted
                }
              />
            }
          />
        </View>

        {/* Active Filter Chips (matching Web EventGridSection) */}
        {hasActiveFilter ? (
          <View style={styles.activeFiltersRow}>
            {selectedCity !== ALL_CITIES && (
              <TouchableOpacity
                style={styles.activeChip}
                onPress={() => setSelectedCity(ALL_CITIES)}
                activeOpacity={0.75}
              >
                <MapPin size={11} color={COLORS.primary} />
                <Text style={styles.activeChipText}>{selectedCity}</Text>
                <X size={12} color={COLORS.primary} />
              </TouchableOpacity>
            )}

            {selectedGenre !== ALL_GENRES && (
              <TouchableOpacity
                style={styles.activeChip}
                onPress={() => setSelectedGenre(ALL_GENRES)}
                activeOpacity={0.75}
              >
                <Music2 size={11} color={COLORS.primary} />
                <Text style={styles.activeChipText}>{selectedGenre}</Text>
                <X size={12} color={COLORS.primary} />
              </TouchableOpacity>
            )}

            {search.trim() !== '' && (
              <View style={styles.activeQueryChip}>
                <Text style={styles.activeQueryText} numberOfLines={1}>
                  &quot;{search.trim()}&quot;
                </Text>
              </View>
            )}

            <TouchableOpacity onPress={handleResetFilters} style={styles.resetBtn}>
              <Text style={styles.resetBtnText}>Reset semua</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Results Header */}
        <View style={styles.resultHeader}>
          <Text style={styles.resultTitle}>Semua Event</Text>
          <Text style={styles.resultBadge}>{events.length} Ditemukan</Text>
        </View>

        {/* Event List / Loading / Empty */}
        <View style={styles.listContainer}>
          {loading ? (
            <LoadingSpinner message="Mencari konser..." />
          ) : events.length === 0 ? (
            <EmptyState
              title="Event Tidak Ditemukan"
              description={
                selectedCity !== ALL_CITIES
                  ? `Belum ada event di ${selectedCity} untuk pencarian ini. Coba kota atau kata kunci lain.`
                  : 'Tidak ada konser yang cocok dengan kata kunci atau filter yang Anda pilih.'
              }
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
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  dropdownRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  activeFiltersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    gap: 8,
    marginTop: 2,
    marginBottom: SPACING.sm,
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  activeChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  activeQueryChip: {
    backgroundColor: COLORS.slate100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    maxWidth: 160,
  },
  activeQueryText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  resetBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  resetBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  resultTitle: {
    fontSize: FONT_SIZE.base + 1,
    fontWeight: '800',
    color: COLORS.text,
  },
  resultBadge: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  listContainer: {
    paddingHorizontal: SPACING.lg,
  },
});
