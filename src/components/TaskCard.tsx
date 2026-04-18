import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, LayoutAnimation, Platform, UIManager } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Radius, Spacing, Typography, Shadow } from '../constants/theme';
import { AppColors } from '../constants/themes';
import { useTheme } from '../context/ThemeContext';
import { useApp } from '../context/AppContext';
import { Task } from '../types';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

interface Props {
  task: Task;
  onCheck: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSchedule?: () => void;
  onReschedule?: () => void;
}

function formatScheduledLabel(task: Task): string {
  if (!task.scheduledDate) return 'UNSCHEDULED';
  const [y, m, d] = task.scheduledDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (task.scheduledTime) {
    const [h, min] = task.scheduledTime.split(':').map(Number);
    const t = new Date();
    t.setHours(h, min);
    const timeLabel = t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    return `${label} · ${timeLabel}`;
  }
  return label;
}

export default function TaskCard({ task, onCheck, onEdit, onDelete, onSchedule, onReschedule }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { colors, priorityColors } = useTheme();
  const { state } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  function toggleExpand() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(v => !v);
  }

  const pColors = task.priority ? priorityColors[task.priority] : null;
  const statusLabel = task.status === 'scheduled' ? formatScheduledLabel(task) : 'UNSCHEDULED';

  return (
    <TouchableOpacity activeOpacity={0.97} onPress={toggleExpand} style={styles.card}>
      <View style={styles.row}>
        <TouchableOpacity style={styles.checkbox} onPress={onCheck} activeOpacity={0.7}>
          <View style={styles.checkboxInner} />
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={styles.taskTitle} numberOfLines={expanded ? undefined : 2}>{task.title}</Text>
          <View style={styles.badges}>
            {pColors && task.priority && (
              <View style={[styles.badge, { backgroundColor: pColors.bg }]}>
                <Text style={[styles.badgeText, { color: pColors.text }]}>P{task.priority}</Text>
              </View>
            )}
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{statusLabel}</Text>
            </View>
            {!!task.scheduledTime && (
              <View style={styles.badge}>
                <MaterialCommunityIcons name="bell-outline" size={11} color={colors.onSurfaceVariant} />
              </View>
            )}
            {task.tags && task.tags.map(tag => {
              const ct = state.customTags.find(t => t.name === tag);
              if (!ct) return null;
              return (
                <View key={tag} style={styles.badge}>
                  <View style={[styles.tagDot, { backgroundColor: ct.color }]} />
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.chevronBtn}>
          <MaterialCommunityIcons name={expanded ? 'chevron-up' : 'chevron-down'} size={22} color={colors.outline} />
        </View>
      </View>

      {expanded && (
        <View style={styles.expandedContent}>
          {!!task.description && <Text style={styles.description}>{task.description}</Text>}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={onEdit} activeOpacity={0.8}>
              <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.onSurface} />
              <Text style={styles.actionBtnText}>Edit</Text>
            </TouchableOpacity>
            {onSchedule && (
              <TouchableOpacity style={styles.actionBtn} onPress={onSchedule} activeOpacity={0.8}>
                <MaterialCommunityIcons name="calendar-plus" size={16} color={colors.onSurface} />
                <Text style={styles.actionBtnText}>Schedule</Text>
              </TouchableOpacity>
            )}
            {onReschedule && (
              <TouchableOpacity style={styles.actionBtn} onPress={onReschedule} activeOpacity={0.8}>
                <MaterialCommunityIcons name="calendar-clock" size={16} color={colors.onSurface} />
                <Text style={styles.actionBtnText}>Reschedule</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDelete]} onPress={onDelete} activeOpacity={0.8}>
              <MaterialCommunityIcons name="trash-can-outline" size={16} color={colors.tertiary} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    card: { backgroundColor: c.surfaceContainerLowest, borderRadius: Radius.xl, marginBottom: Spacing.sm, ...Shadow.card, overflow: 'hidden' },
    row: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: Spacing.sm },
    checkbox: { width: 26, height: 26, borderRadius: Radius.sm, borderWidth: 2, borderColor: c.outlineVariant, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    checkboxInner: { width: 10, height: 10, borderRadius: 3 },
    content: { flex: 1, gap: 6 },
    taskTitle: { fontSize: 16, fontFamily: Typography.fontBodySemiBold, color: c.onSurface, lineHeight: 22 },
    tagDot: { width: 6, height: 6, borderRadius: 3 },
    badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, backgroundColor: c.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' },
    badgeText: { fontSize: 10, fontFamily: Typography.fontBodySemiBold, color: c.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 0.5 },
    chevronBtn: { padding: 4, flexShrink: 0 },
    expandedContent: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.md, borderTopWidth: 1, borderTopColor: c.surfaceContainerLow },
    description: { fontSize: 14, fontFamily: Typography.fontBody, color: c.onSurfaceVariant, lineHeight: 20, paddingVertical: Spacing.sm },
    actionRow: { flexDirection: 'row', gap: Spacing.xs, marginTop: Spacing.xs },
    actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: Radius.md, backgroundColor: c.surfaceContainerLow },
    actionBtnText: { fontSize: 13, fontFamily: Typography.fontBodyMedium, color: c.onSurface },
    actionBtnDelete: { flex: 0, paddingHorizontal: 14, backgroundColor: `${c.tertiaryFixed}50` },
  });
}
