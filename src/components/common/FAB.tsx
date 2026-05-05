import React from 'react';
import { TouchableOpacity, StyleSheet, type ViewStyle } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, BORDER_RADIUS } from '../../constants/theme';

interface FABProps {
  onPress: () => void;
  icon?: string;
  style?: ViewStyle;
  color?: string;
}

export const FAB: React.FC<FABProps> = ({ onPress, icon = 'plus', style, color = COLORS.primary }) => {
  return (
    <TouchableOpacity style={[styles.fab, { backgroundColor: color }, style]} onPress={onPress} activeOpacity={0.8}>
      <Icon name={icon} size={28} color={COLORS.white} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
});
