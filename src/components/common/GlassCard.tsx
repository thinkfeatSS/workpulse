/**
 * GlassCard — Glassmorphism-style card with blur and transparency.
 * Uses semi-transparent backgrounds with soft borders for a frosted-glass effect.
 */
import React from 'react';
import { View, StyleSheet, type ViewStyle, type StyleProp } from 'react-native';
import { useTheme } from '../ThemeProvider';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: 'light' | 'medium' | 'heavy';
}

export const GlassCard: React.FC<Props> = ({ children, style, intensity = 'medium' }) => {
  const theme = useTheme();

  const opacityMap = { light: 0.06, medium: 0.1, heavy: 0.18 };
  const borderOpacity = { light: 0.08, medium: 0.14, heavy: 0.22 };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: `rgba(255, 255, 255, ${opacityMap[intensity]})`,
          borderColor: `rgba(255, 255, 255, ${borderOpacity[intensity]})`,
        },
        style,
      ]}>
      {/* Top edge shine */}
      <View style={[styles.shine, { opacity: intensity === 'heavy' ? 0.15 : 0.08 }]} />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#FFFFFF',
  },
});
