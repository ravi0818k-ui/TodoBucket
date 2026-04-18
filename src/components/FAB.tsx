import React, { useMemo } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Shadow, Radius } from '../constants/theme';
import { AppColors } from '../constants/themes';
import { useTheme } from '../context/ThemeContext';

// Tab bar height: outer paddingTop 8 + inner 6 + item 8 + icon 22 + gap 2 + label 11 + item 8 + inner 6 + outer 8 + 16 clear = 95
const TAB_BAR_FIXED_HEIGHT = 79 + 16;

interface Props {
  onPress: () => void;
}

export default function FAB({ onPress }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const bottom = insets.bottom + TAB_BAR_FIXED_HEIGHT;

  return (
    <TouchableOpacity style={[styles.fab, { bottom }]} onPress={onPress} activeOpacity={0.85}>
      <MaterialCommunityIcons name="plus" size={30} color={colors.onPrimary} />
    </TouchableOpacity>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    fab: {
      position: 'absolute',
      right: 24,
      width: 60,
      height: 60,
      borderRadius: Radius.full,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 40,
      ...Shadow.fab,
    },
  });
}
