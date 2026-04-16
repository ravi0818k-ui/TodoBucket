import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Shadow, Radius } from '../constants/theme';

// Tab bar height breakdown:
//   outer paddingBottom = insets.bottom + 8
//   inner pill paddingVertical = 6
//   tab item paddingVertical = 8 × 2
//   icon = 22, gap = 2, label ≈ 11
//   → fixed portion ≈ 63px  (8 + 6 + 8 + 22 + 2 + 11 + 6)
//   + 16px breathing room above the pill
const TAB_BAR_FIXED_HEIGHT = 63 + 16;

interface Props {
  onPress: () => void;
}

export default function FAB({ onPress }: Props) {
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + TAB_BAR_FIXED_HEIGHT;

  return (
    <TouchableOpacity
      style={[styles.fab, { bottom }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <MaterialCommunityIcons name="plus" size={30} color={Colors.onPrimary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 24,
    width: 60,
    height: 60,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
    ...Shadow.fab,
  },
});
