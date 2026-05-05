import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, FONT_SIZES } from '../../constants/theme';

interface BadgeProps {
  label: string;
  color?: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ label, color = COLORS.primary, size = 'sm' }) => {
  return (
    <View style={[styles.badge, { backgroundColor: color + '20' }, size === 'md' && styles.md]}>
      <Text style={[styles.label, { color }, size === 'md' && styles.mdLabel]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
  },
  md: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  label: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  mdLabel: {
    fontSize: FONT_SIZES.sm,
  },
});
