import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  StyleSheet,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, Check, Search, X } from 'lucide-react-native';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';

export interface DropdownOption {
  label: string;
  value: string;
}

interface FilterDropdownProps {
  label: string;
  value: string;
  options: (string | DropdownOption)[];
  onSelect: (value: string) => void;
  icon?: React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  isDefaultValue?: boolean;
}

export const FilterDropdown: React.FC<FilterDropdownProps> = ({
  label,
  value,
  options,
  onSelect,
  icon,
  searchable = false,
  searchPlaceholder = 'Cari pilihan...',
  isDefaultValue = false,
}) => {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;

  const normalizedOptions: DropdownOption[] = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string' ? { label: opt, value: opt } : opt
      ),
    [options]
  );

  const selectedOption = useMemo(
    () =>
      normalizedOptions.find((o) => o.value === value) || {
        label: value,
        value,
      },
    [normalizedOptions, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter(
      (o) =>
        o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)
    );
  }, [normalizedOptions, query]);

  useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();

    if (visible) {
      slideAnim.setValue(24);
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 65,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, rotateAnim, slideAnim]);

  const chevronRotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const handleClose = () => {
    setVisible(false);
    setQuery('');
  };

  const handlePick = (val: string) => {
    onSelect(val);
    handleClose();
  };

  const isHighlighted = !isDefaultValue;

  return (
    <>
      <TouchableOpacity
        style={[
          styles.trigger,
          isHighlighted && styles.triggerActive,
        ]}
        onPress={() => setVisible(true)}
        activeOpacity={0.82}
      >
        {icon ? (
          <View
            style={[
              styles.triggerIconBox,
              isHighlighted && styles.triggerIconBoxActive,
            ]}
          >
            {icon}
          </View>
        ) : null}

        <View style={styles.triggerTextCol}>
          <Text style={styles.triggerLabel} numberOfLines={1}>
            {label}
          </Text>
          <Text
            style={[
              styles.triggerValue,
              isHighlighted && styles.triggerValueActive,
            ]}
            numberOfLines={1}
          >
            {selectedOption.label}
          </Text>
        </View>

        <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
          <ChevronDown
            size={16}
            color={isHighlighted ? COLORS.primary : COLORS.textMuted}
          />
        </Animated.View>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={handleClose}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.backdropPress} onPress={handleClose} />

          <Animated.View
            style={[
              styles.sheet,
              {
                paddingBottom: Math.max(insets.bottom, SPACING.md) + SPACING.sm,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Drag Handle */}
            <View style={styles.handleWrap}>
              <View style={styles.handleBar} />
            </View>

            {/* Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                {icon ? <View style={styles.sheetIconBox}>{icon}</View> : null}
                <View>
                  <Text style={styles.sheetTitle}>Pilih {label}</Text>
                  <Text style={styles.sheetSub}>
                    {normalizedOptions.length} pilihan tersedia
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={handleClose}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Optional Search */}
            {searchable && (
              <View style={styles.searchWrap}>
                <Search size={16} color={COLORS.textMuted} style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.searchInput}
                  placeholder={searchPlaceholder}
                  placeholderTextColor={COLORS.textSubtle}
                  value={query}
                  onChangeText={setQuery}
                  autoCapitalize="none"
                />
                {query.length > 0 && (
                  <TouchableOpacity onPress={() => setQuery('')}>
                    <X size={15} color={COLORS.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Options List */}
            <FlatList
              data={filteredOptions}
              keyExtractor={(item) => item.value}
              style={styles.list}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={styles.emptySearch}>
                  <Text style={styles.emptySearchText}>
                    Tidak ditemukan pilihan &quot;{query}&quot;
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <TouchableOpacity
                    style={[
                      styles.optionRow,
                      isSelected && styles.optionRowSelected,
                    ]}
                    onPress={() => handlePick(item.value)}
                    activeOpacity={0.78}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                      ]}
                    >
                      {item.label}
                    </Text>

                    {isSelected ? (
                      <View style={styles.checkBadge}>
                        <Check size={13} color="#ffffff" strokeWidth={3} />
                      </View>
                    ) : (
                      <View style={styles.unselectedCircle} />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.sm + 1,
    minHeight: 52,
    gap: 8,
    ...SHADOWS.xs,
  },
  triggerActive: {
    backgroundColor: COLORS.accentLight,
    borderColor: '#93c5fd',
  },
  triggerIconBox: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm + 2,
    backgroundColor: COLORS.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerIconBoxActive: {
    backgroundColor: '#dbeafe',
  },
  triggerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  triggerLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textSubtle,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  triggerValue: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 1,
  },
  triggerValueActive: {
    color: COLORS.primary,
  },

  // Modal & Bottom Sheet
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
  },
  backdropPress: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    maxHeight: '76%',
    ...SHADOWS.lg,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.slate200,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sheetIconBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontSize: FONT_SIZE.base + 1,
    fontWeight: '800',
    color: COLORS.text,
  },
  sheetSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    color: COLORS.text,
    paddingVertical: 0,
  },
  list: {
    marginTop: SPACING.sm,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    gap: 6,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  optionRowSelected: {
    backgroundColor: COLORS.accentLight,
    borderColor: '#bfdbfe',
  },
  optionText: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  optionTextSelected: {
    fontWeight: '800',
    color: COLORS.primary,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unselectedCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.slate200,
  },
  emptySearch: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
  },
  emptySearchText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
  },
});
