/**
 * MiniBarChart — Lightweight 7-day bar chart for dashboard.
 */
import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../ThemeProvider';
import { COLORS } from '../../constants/theme';

interface DataPoint {
  label: string;
  value: number;
}

interface Props {
  data: DataPoint[];
  height?: number;
  barColor?: string;
  activeIndex?: number;
}

export const MiniBarChart = React.memo<Props>(function MiniBarChart({
  data,
  height = 120,
  barColor = COLORS.primary,
  activeIndex,
}) {
  const theme = useTheme();
  const maxVal = useMemo(() => Math.max(...data.map(d => d.value), 1), [data]);

  return (
    <View style={[styles.container, { height }]}>
      {data.map((point, i) => {
        const barHeight = (point.value / maxVal) * (height - 28);
        const isActive = activeIndex !== undefined ? i === activeIndex : i === data.length - 1;
        return (
          <Animated.View
            key={i}
            entering={FadeInUp.delay(i * 60).duration(400)}
            style={styles.col}>
            <View style={[styles.barTrack, { height: height - 28, backgroundColor: theme.inputBackground }]}>
              <View
                style={[
                  styles.bar,
                  {
                    height: Math.max(barHeight, 3),
                    backgroundColor: isActive ? barColor : `${barColor}60`,
                    borderRadius: 4,
                  },
                ]}
              />
            </View>
            <Text style={[styles.label, { color: isActive ? theme.text : theme.textTertiary }]}>
              {point.label}
            </Text>
          </Animated.View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  col: {
    flex: 1,
    alignItems: 'center',
  },
  barTrack: {
    width: '100%',
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
});
