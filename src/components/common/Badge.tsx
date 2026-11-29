import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { COLORS, RADIUS, SPACING, FONT_SIZE } from '../../constants/theme';

export interface BadgeProps {
  label: string;
  variant?: 'success' | 'danger' | 'info' | 'warning' | 'primary' | 'muted';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  icon,
  style,
}) => {
  const getContainerStyle = (): ViewStyle[] => {
    const list: ViewStyle[] = [styles.base];

    if (size === 'sm') list.push(styles.sizeSm);
    if (size === 'md') list.push(styles.sizeMd);

    if (variant === 'success') list.push(styles.success);
    if (variant === 'danger') list.push(styles.danger);
    if (variant === 'info') list.push(styles.info);
    if (variant === 'warning') list.push(styles.warning);
    if (variant === 'primary') list.push(styles.primary);
    if (variant === 'muted') list.push(styles.muted);

    if (style) list.push(style);

    return list;
  };

  const getTextStyle = (): TextStyle[] => {
    const list: TextStyle[] = [styles.text];

    if (size === 'sm') list.push(styles.textSm);

    if (variant === 'success') list.push(styles.textSuccess);
    if (variant === 'danger') list.push(styles.textDanger);
    if (variant === 'info') list.push(styles.textInfo);
    if (variant === 'warning') list.push(styles.textWarning);
    if (variant === 'primary') list.push(styles.textPrimary);
    if (variant === 'muted') list.push(styles.textMuted);

    return list;
  };

  return (
    <View style={getContainerStyle()}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text style={getTextStyle()}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  sizeSm: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  sizeMd: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  icon: {
    marginRight: 4,
  },

  // Variants
  success: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  danger: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  info: {
    backgroundColor: COLORS.infoBg,
    borderColor: COLORS.infoBorder,
  },
  warning: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
  },
  primary: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: '#c7d2fe',
  },
  muted: {
    backgroundColor: COLORS.slate100,
    borderColor: COLORS.border,
  },

  // Text
  text: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  textSm: {
    fontSize: 10,
  },
  textSuccess: {
    color: COLORS.success,
  },
  textDanger: {
    color: COLORS.danger,
  },
  textInfo: {
    color: COLORS.info,
  },
  textWarning: {
    color: COLORS.warning,
  },
  textPrimary: {
    color: COLORS.primary,
  },
  textMuted: {
    color: COLORS.textMuted,
  },
});

export default Badge;
