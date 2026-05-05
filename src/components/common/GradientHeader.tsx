/**
 * GradientHeader — Gradient background hero section for screen headers.
 */
import React from 'react';
import { View, Text, StyleSheet, StatusBar, type ViewStyle, type StyleProp } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  title?: string;
  subtitle?: string;
  colors?: string[];
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  height?: number;
}

export const GradientHeader: React.FC<Props> = ({
  title,
  subtitle,
  colors = ['#4338CA', '#6366F1', '#818CF8'],
  children,
  style,
  height,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top + 12 }, height ? { height } : {}, style]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />
      {title && <Text style={styles.title}>{title}</Text>}
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.7)',
  },
  circle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  circle1: {
    width: 200,
    height: 200,
    top: -60,
    right: -40,
  },
  circle2: {
    width: 140,
    height: 140,
    bottom: -30,
    left: -30,
  },
});
