import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Shadow, Radius } from '../constants/theme';

// Tab bar height breakdown (all values excluding insets.bottom):
//   outer paddingTop:      8
//   inner paddingTop:      6
//   item paddingTop:       8
//   icon:                 22
//   gap:                   2
//   label (fontSize 9):   11
//   item paddingBottom:    8
//   inner paddingBottom:   6
//   outer paddingBottom:   8
//   → tab bar height ≈    79px  (above the safe-area inset)
//   + 16px clear gap so the FAB floats visibly above the pill
const TAB_BAR_FIXED_HEIGHT = 79 + 16;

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
