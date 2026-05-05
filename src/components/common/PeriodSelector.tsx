/**
 * PeriodSelector — Pill-style tab selector for time periods.
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useTheme } from '../ThemeProvider';
import { COLORS } from '../../constants/theme';

export type PeriodOption = { key: string; label: string };

interface Props {
  options: PeriodOption[];
  selected: string;
  onSelect: (key: string) => void;
}

export const PeriodSelector = React.memo<Props>(function PeriodSelector({ options, selected, onSelect }) {
  const theme = useTheme();

  return (
    <View style={[styles.row, { backgroundColor: theme.inputBackground }]}>
      {options.map(opt => {
        const isActive = opt.key === selected;
        return (
          <TouchableOpacity
            key={opt.key}
            onPress={() => onSelect(opt.key)}
            style={[
              styles.pill,
              isActive && { backgroundColor: COLORS.primary },
            ]}
            activeOpacity={0.7}>
            <Text
              style={[
                styles.label,
                { color: isActive ? '#FFFFFF' : theme.textSecondary },
              ]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  pill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});
