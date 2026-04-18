import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { AppColors } from '../constants/themes';
import { Radius, Typography } from '../constants/theme';

interface Props {
  selected: string[];
  onChange: (tags: string[]) => void;
}

export default function TagSelector({ selected, onChange }: Props) {
  const { state } = useApp();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  function toggle(name: string) {
    onChange(selected.includes(name) ? [] : [name]);
  }

  return (
    <View style={styles.row}>
      {state.customTags.map(tag => {
        const active = selected.includes(tag.name);
        return (
          <TouchableOpacity
            key={tag.id}
            style={[
              styles.chip,
              active && { backgroundColor: tag.color + '1a', borderColor: tag.color },
            ]}
            onPress={() => toggle(tag.name)}
            activeOpacity={0.75}
          >
            <View style={[styles.dot, { backgroundColor: tag.color }]} />
            <Text style={[styles.label, active && { color: tag.color, fontFamily: Typography.fontBodySemiBold }]}>
              {tag.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    chip: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      paddingHorizontal: 12, paddingVertical: 7,
      borderRadius: Radius.full,
      backgroundColor: c.surfaceContainerLow,
      borderWidth: 1, borderColor: c.outlineVariant,
    },
    dot: { width: 7, height: 7, borderRadius: 4 },
    label: { fontSize: 13, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant },
  });
}
