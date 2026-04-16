import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography, Shadow } from '../constants/theme';
import { Idea } from '../types';

interface Props {
  idea: Idea;
  onMakeTodo: () => void;
  onDelete: () => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function IdeaCard({ idea, onMakeTodo, onDelete }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name="lightbulb-outline" size={18} color={Colors.primary} />
        </View>
        <Text style={styles.date}>{formatDate(idea.createdAt)}</Text>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={onDelete}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialCommunityIcons name="trash-can-outline" size={16} color={Colors.outline} />
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>{idea.title}</Text>
      {!!idea.description && (
        <Text style={styles.description} numberOfLines={3}>
          {idea.description}
        </Text>
      )}

      <TouchableOpacity style={styles.makeTodoBtn} onPress={onMakeTodo} activeOpacity={0.8}>
        <MaterialCommunityIcons name="transfer-right" size={16} color={Colors.primary} />
        <Text style={styles.makeTodoBtnText}>Make it a Todo</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadow.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: Spacing.xs,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  date: {
    flex: 1,
    fontSize: 11,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.outline,
    marginLeft: 4,
  },
  deleteBtn: {
    padding: 4,
  },
  title: {
    fontSize: 17,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.onSurface,
    lineHeight: 24,
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    fontFamily: Typography.fontBody,
    color: Colors.onSurfaceVariant,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  makeTodoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    marginTop: 4,
  },
  makeTodoBtnText: {
    fontSize: 14,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.primary,
  },
});
