import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TAGS, TAG_COLORS, TagName } from '../constants/tags';
import { Colors, Radius, Typography } from '../constants/theme';

interface Props {
  selected: string[];
  onChange: (tags: string[]) => void;
}

export default function TagSelector({ selected, onChange }: Props) {
  function toggle(tag: TagName) {
    onChange(selected.includes(tag) ? [] : [tag]);
  }

  return (
    <View style={styles.row}>
      {TAGS.map(tag => {
        const active = selected.includes(tag);
        const colors = TAG_COLORS[tag];
        return (
          <TouchableOpacity
            key={tag}
            style={[
              styles.chip,
              active && { backgroundColor: colors.bg, borderColor: colors.dot },
            ]}
            onPress={() => toggle(tag)}
            activeOpacity={0.75}
          >
            <View style={[styles.dot, { backgroundColor: colors.dot }]} />
            <Text style={[styles.label, active && { color: colors.text, fontFamily: Typography.fontBodySemiBold }]}>
              {tag}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  label: {
    fontSize: 13,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurfaceVariant,
  },
});
