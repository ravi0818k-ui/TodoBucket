import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Radius, Spacing, Typography, Shadow } from '../constants/theme';
import { AppColors } from '../constants/themes';
import { useTheme } from '../context/ThemeContext';
import { Idea } from '../types';

interface Props {
  idea: Idea;
  onMakeTodo: () => void;
  onDelete: () => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function IdeaCard({ idea, onMakeTodo, onDelete }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name="lightbulb-outline" size={18} color={colors.primary} />
        </View>
        <Text style={styles.date}>{formatDate(idea.createdAt)}</Text>
        <TouchableOpacity style={styles.deleteBtn} onPress={onDelete} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <MaterialCommunityIcons name="trash-can-outline" size={16} color={colors.outline} />
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>{idea.title}</Text>
      {!!idea.description && (
        <Text style={styles.description} numberOfLines={3}>{idea.description}</Text>
      )}

      <TouchableOpacity style={styles.makeTodoBtn} onPress={onMakeTodo} activeOpacity={0.8}>
        <MaterialCommunityIcons name="transfer-right" size={16} color={colors.primary} />
        <Text style={styles.makeTodoBtnText}>Make it a Todo</Text>
      </TouchableOpacity>
    </View>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: c.surfaceContainerLowest,
      borderRadius: Radius.xl,
      padding: Spacing.md,
      marginBottom: Spacing.sm,
      ...Shadow.card,
    },
    topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm, gap: Spacing.xs },
    iconWrap: { width: 30, height: 30, borderRadius: Radius.sm, backgroundColor: c.primaryFixed, alignItems: 'center', justifyContent: 'center' },
    date: { flex: 1, fontSize: 11, fontFamily: Typography.fontBodyMedium, color: c.outline, marginLeft: 4 },
    deleteBtn: { padding: 4 },
    title: { fontSize: 17, fontFamily: Typography.fontBodySemiBold, color: c.onSurface, lineHeight: 24, marginBottom: 6 },
    description: { fontSize: 14, fontFamily: Typography.fontBody, color: c.onSurfaceVariant, lineHeight: 20, marginBottom: Spacing.md },
    makeTodoBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, paddingVertical: 12, borderRadius: Radius.md,
      borderWidth: 1.5, borderColor: c.primary, marginTop: 4,
    },
    makeTodoBtnText: { fontSize: 14, fontFamily: Typography.fontBodySemiBold, color: c.primary },
  });
}
