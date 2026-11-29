import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { MapPin, Calendar, Ticket } from 'lucide-react-native';
import { Event } from '../../types';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';
import { resolveImageUrl } from '../../constants/config';
import { formatRupiah } from '../../utils/currency';
import { formatDate } from '../../utils/date';

interface EventCardProps {
  event: Event;
  onPress: () => void;
  style?: ViewStyle;
  variant?: 'vertical' | 'horizontal';
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  onPress,
  style,
  variant = 'vertical',
}) => {
  const imageUrl = resolveImageUrl(event.poster);
  const formattedDate = formatDate(event.event_date);
  const priceDisplay = formatRupiah(event.min_price);

  if (variant === 'horizontal') {
    return (
      <TouchableOpacity
        style={[styles.horizontalCard, style]}
        activeOpacity={0.88}
        onPress={onPress}
      >
        <View style={styles.horizontalImageContainer}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.horizontalImage}
            resizeMode="cover"
          />
          {event.genre ? (
            <View style={styles.genreBadge}>
              <Text style={styles.genreBadgeText}>{event.genre}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.horizontalContent}>
          <Text style={styles.eventTitle} numberOfLines={2}>
            {event.name}
          </Text>

          {event.venue ? (
            <View style={styles.metaRow}>
              <MapPin size={12} color={COLORS.textMuted} style={styles.metaIcon} />
              <Text style={styles.metaText} numberOfLines={1}>
                {event.venue}{event.city ? `, ${event.city}` : ''}
              </Text>
            </View>
          ) : null}

          {formattedDate ? (
            <View style={styles.metaRow}>
              <Calendar size={12} color={COLORS.textMuted} style={styles.metaIcon} />
              <Text style={styles.metaText} numberOfLines={1}>
                {formattedDate}
              </Text>
            </View>
          ) : null}

          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>Mulai dari</Text>
            <Text style={styles.priceValue}>{priceDisplay}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.verticalCard, style]}
      activeOpacity={0.88}
      onPress={onPress}
    >
      <View style={styles.verticalImageContainer}>
        <Image
          source={{ uri: imageUrl }}
          style={styles.verticalImage}
          resizeMode="cover"
        />
        {event.genre ? (
          <View style={styles.genreBadge}>
            <Text style={styles.genreBadgeText}>{event.genre}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.verticalContent}>
        <Text style={styles.eventTitle} numberOfLines={2}>
          {event.name}
        </Text>

        {event.venue ? (
          <View style={styles.metaRow}>
            <MapPin size={12} color={COLORS.textMuted} style={styles.metaIcon} />
            <Text style={styles.metaText} numberOfLines={1}>
              {event.venue}{event.city ? `, ${event.city}` : ''}
            </Text>
          </View>
        ) : null}

        {formattedDate ? (
          <View style={styles.metaRow}>
            <Calendar size={12} color={COLORS.textMuted} style={styles.metaIcon} />
            <Text style={styles.metaText} numberOfLines={1}>
              {formattedDate}
            </Text>
          </View>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.footerRow}>
          <View>
            <Text style={styles.priceLabel}>Mulai dari</Text>
            <Text style={styles.priceValue}>{priceDisplay}</Text>
          </View>
          <View style={styles.buyBadge}>
            <Ticket size={12} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.buyBadgeText}>Beli</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  // Horizontal Slider Card
  horizontalCard: {
    width: 220,
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  horizontalImageContainer: {
    width: '100%',
    height: 125,
    position: 'relative',
    backgroundColor: COLORS.surfaceLight,
  },
  horizontalImage: {
    width: '100%',
    height: '100%',
  },
  horizontalContent: {
    padding: SPACING.sm + 2,
  },

  // Vertical Full Grid Card
  verticalCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  verticalImageContainer: {
    width: '100%',
    height: 160,
    position: 'relative',
    backgroundColor: COLORS.surfaceLight,
  },
  verticalImage: {
    width: '100%',
    height: '100%',
  },
  verticalContent: {
    padding: SPACING.md,
  },

  // Shared Badges & Text
  genreBadge: {
    position: 'absolute',
    top: SPACING.xs + 2,
    left: SPACING.xs + 2,
    backgroundColor: 'rgba(17, 29, 94, 0.85)',
    paddingHorizontal: SPACING.xs + 2,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  genreBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  eventTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  metaIcon: {
    marginRight: 4,
  },
  metaText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.sm,
  },
  priceContainer: {
    marginTop: SPACING.xs + 2,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 10,
    color: COLORS.textSubtle,
    fontWeight: '500',
  },
  priceValue: {
    fontSize: FONT_SIZE.sm + 1,
    fontWeight: '800',
    color: COLORS.primary,
  },
  buyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  buyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

export default EventCard;
