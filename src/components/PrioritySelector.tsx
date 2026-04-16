import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Radius, Typography, priorityColors } from '../constants/theme';
import { Priority } from '../types';

interface Props {
  value?: Priority;
  onChange: (p: Priority | undefined) => void;
}

export default function PrioritySelector({ value, onChange }: Props) {
  const priorities: Priority[] = [1, 2, 3, 4, 5];

  return (
    <View style={styles.row}>
      {priorities.map(p => {
        const active = value === p;
        const colors = priorityColors[p];
        return (
          <TouchableOpacity
            key={p}
            style={[
              styles.pill,
              active ? { backgroundColor: colors.bg, borderColor: colors.text } : styles.pillInactive,
            ]}
            onPress={() => onChange(active ? undefined : p)}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.pillText,
                { color: active ? colors.text : Colors.outline },
              ]}
            >
              {p}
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
    gap: 8,
  },
  pill: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  pillInactive: {
    backgroundColor: Colors.surfaceContainerLow,
    borderColor: Colors.outlineVariant,
  },
  pillText: {
    fontSize: 15,
    fontFamily: Typography.fontBodySemiBold,
  },
});
