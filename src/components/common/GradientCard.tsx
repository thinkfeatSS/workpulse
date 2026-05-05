import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { BORDER_RADIUS, SPACING, COLORS } from '../../constants/theme';

interface GradientCardProps {
  children: React.ReactNode;
  color?: string;
  style?: ViewStyle;
}

export const GradientCard: React.FC<GradientCardProps> = ({
  children,
  color = COLORS.primary,
  style,
}) => {
  return (
    <View style={[styles.card, { backgroundColor: color }, style]}>
      <View style={styles.shineTop} />
      <View style={styles.shineBottom} />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  shineTop: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  shineBottom: {
    position: 'absolute',
    bottom: -30,
    left: -20,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
});
