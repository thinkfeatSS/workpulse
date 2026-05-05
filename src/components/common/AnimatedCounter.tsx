/**
 * AnimatedCounter — Smooth counting animation for earnings display.
 * Uses Reanimated for 60fps performance.
 */
import React, { useEffect } from 'react';
import { Text, StyleSheet, type TextStyle, type StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  useDerivedValue,
  useAnimatedReaction,
  runOnJS,
} from 'react-native-reanimated';

const AnimatedText = Animated.createAnimatedComponent(Text);

interface Props {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  style?: StyleProp<TextStyle>;
  decimals?: number;
}

export const AnimatedCounter: React.FC<Props> = ({
  value,
  prefix = '',
  suffix = '',
  duration = 800,
  style,
  decimals = 0,
}) => {
  const animatedValue = useSharedValue(0);
  const [displayText, setDisplayText] = React.useState(
    `${prefix}${formatNumber(0, decimals)}${suffix}`,
  );

  useEffect(() => {
    animatedValue.value = withTiming(value, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [value, duration]);

  useAnimatedReaction(
    () => animatedValue.value,
    (current) => {
      const formatted = `${prefix}${formatNumberJS(current, decimals)}${suffix}`;
      runOnJS(setDisplayText)(formatted);
    },
    [prefix, suffix, decimals],
  );

  return <Text style={[styles.text, style]}>{displayText}</Text>;
};

function formatNumber(n: number, decimals: number): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatNumberJS(n: number, decimals: number): string {
  'worklet';
  const rounded = decimals > 0
    ? Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals)
    : Math.round(n);
  // Simple comma formatting on worklet
  const parts = rounded.toFixed(decimals).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

const styles = StyleSheet.create({
  text: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
