import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, LayoutAnimation, Platform, UIManager,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { randomUUID } from 'expo-crypto';

import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { RecurringTask, RecurringFrequency } from '../types';
import { Colors, Radius, Spacing, Typography, Shadow } from '../constants/theme';
import {
  scheduleRecurringNotifications,
  cancelRecurringNotifications,
  describeRecurring,
} from '../services/recurringNotifications';
import { requestNotificationPermission } from '../services/notifications';

import TopAppBar from '../components/TopAppBar';
import FAB from '../components/FAB';
import EmptyState from '../components/EmptyState';
import RecurringFormModal from '../components/RecurringFormModal';
import ConfirmDialog from '../components/ConfirmDialog';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const FREQ_COLORS: Record<RecurringFrequency, { bg: string; text: string; dot: string }> = {
  daily:     { bg: '#eff6ff', text: '#3b82f6', dot: '#3b82f6' },
  weekly:    { bg: '#f0fdf4', text: '#22c55e', dot: '#22c55e' },
  monthly:   { bg: '#fef9c3', text: '#ca8a04', dot: '#ca8a04' },
  quarterly: { bg: '#fdf4ff', text: '#a855f7', dot: '#a855f7' },
  yearly:    { bg: '#fff1f2', text: '#f43f5e', dot: '#f43f5e' },
};

const FREQ_ICONS: Record<RecurringFrequency, string> = {
  daily:     'weather-sunny',
  weekly:    'calendar-week',
  monthly:   'calendar-month',
  quarterly: 'calendar-refresh',
  yearly:    'calendar-star',
};

function RecurringCard({
  task,
  onEdit,
  onDelete,
}: {
  task: RecurringTask;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const fc = FREQ_COLORS[task.frequency];

  function toggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(v => !v);
  }

  return (
    <TouchableOpacity style={styles.card} onPress={toggle} activeOpacity={0.97}>
      <View style={styles.cardRow}>
        {/* Frequency icon */}
        <View style={[styles.freqIcon, { backgroundColor: fc.bg }]}>
          <MaterialCommunityIcons name={FREQ_ICONS[task.frequency] as any} size={20} color={fc.text} />
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle} numberOfLines={expanded ? undefined : 1}>
            {task.title}
          </Text>
          {!!task.description && expanded && (
            <Text style={styles.cardDesc}>{task.description}</Text>
          )}
          <View style={styles.cardMeta}>
            <View style={[styles.freqBadge, { backgroundColor: fc.bg }]}>
              <Text style={[styles.freqBadgeText, { color: fc.text }]}>
                {task.frequency.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.cardSchedule}>{describeRecurring(task)}</Text>
          </View>
        </View>

        <View style={styles.chevron}>
          <MaterialCommunityIcons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={Colors.outline}
          />
        </View>
      </View>

      {expanded && (
        <View style={styles.cardActions}>
          <TouchableOpacity style={styles.actionBtn} onPress={onEdit} activeOpacity={0.8}>
            <MaterialCommunityIcons name="pencil-outline" size={16} color={Colors.onSurface} />
            <Text style={styles.actionBtnText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnDelete]}
            onPress={onDelete}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={16} color={Colors.tertiary} />
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function RecurringScreen() {
  const { state, addRecurring, updateRecurring, deleteRecurring } = useApp();
  const { showToast } = useToast();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<RecurringTask | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RecurringTask | null>(null);

  function openAdd() {
    setEditingTask(null);
    setModalVisible(true);
  }

  function openEdit(task: RecurringTask) {
    setEditingTask(task);
    setModalVisible(true);
  }

  async function handleSave(data: Omit<RecurringTask, 'id' | 'createdAt' | 'notificationIds'>) {
    const granted = await requestNotificationPermission();
    if (!granted) {
      showToast({ message: 'Enable notifications to get recurring reminders', type: 'danger' });
    }

    if (editingTask) {
      // Cancel old notifications
      await cancelRecurringNotifications(editingTask.notificationIds);
      const notificationIds = granted
        ? await scheduleRecurringNotifications({ ...editingTask, ...data })
        : [];
      updateRecurring({ ...editingTask, ...data, notificationIds });
      showToast({ message: 'Recurring task updated', type: 'info' });
    } else {
      const newTask: RecurringTask = {
        id: randomUUID(),
        ...data,
        notificationIds: [],
        createdAt: new Date().toISOString(),
      };
      const notificationIds = granted
        ? await scheduleRecurringNotifications(newTask)
        : [];
      addRecurring({ ...newTask, notificationIds });
      showToast({ message: 'Recurring task created', type: 'success' });
    }

    setModalVisible(false);
    setEditingTask(null);
  }

  async function handleDelete(task: RecurringTask) {
    await cancelRecurringNotifications(task.notificationIds);
    deleteRecurring(task.id);
    setConfirmDelete(null);
    showToast({ message: `"${task.title}" removed`, type: 'danger' });
  }

  return (
    <View style={styles.screen}>
      <TopAppBar showMenu showSettings />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerSub}>AUTOMATION</Text>
          <Text style={styles.headerTitle}>Recurring</Text>
          <Text style={styles.headerDesc}>Set it once, get reminded forever.</Text>
        </View>

        {state.recurringTasks.length === 0 ? (
          <EmptyState
            icon="repeat"
            title="No recurring tasks"
            subtitle="Tap + to set up your first recurring reminder."
          />
        ) : (
          state.recurringTasks.map(task => (
            <RecurringCard
              key={task.id}
              task={task}
              onEdit={() => openEdit(task)}
              onDelete={() => setConfirmDelete(task)}
            />
          ))
        )}

        <View style={styles.bottomPad} />
      </ScrollView>

      <FAB onPress={openAdd} />

      <RecurringFormModal
        visible={modalVisible}
        initialTask={editingTask ?? undefined}
        onClose={() => { setModalVisible(false); setEditingTask(null); }}
        onSave={handleSave}
      />

      <ConfirmDialog
        visible={!!confirmDelete}
        title="Delete Recurring Task?"
        message={`Are you sure you want to delete "${confirmDelete?.title}"? This will also cancel all future reminders.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={() => confirmDelete && handleDelete(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md, flexGrow: 1 },
  header: { marginBottom: Spacing.lg },
  headerSub: {
    fontSize: 10, fontFamily: Typography.fontBodySemiBold,
    color: Colors.primary, letterSpacing: 1.5, marginBottom: 4,
  },
  headerTitle: {
    fontSize: 36, fontFamily: Typography.fontHeadline,
    color: Colors.onSurface, letterSpacing: -0.5,
  },
  headerDesc: {
    fontSize: 13, fontFamily: Typography.fontBody,
    color: Colors.onSurfaceVariant, marginTop: 4,
  },
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    marginBottom: Spacing.sm,
    ...Shadow.card,
    overflow: 'hidden',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  freqIcon: {
    width: 40, height: 40, borderRadius: Radius.md,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  cardContent: { flex: 1, gap: 4 },
  cardTitle: {
    fontSize: 15, fontFamily: Typography.fontBodySemiBold, color: Colors.onSurface,
  },
  cardDesc: {
    fontSize: 13, fontFamily: Typography.fontBody,
    color: Colors.onSurfaceVariant, lineHeight: 18,
  },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  freqBadge: {
    paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.full,
  },
  freqBadgeText: { fontSize: 9, fontFamily: Typography.fontBodySemiBold, letterSpacing: 0.5 },
  cardSchedule: {
    fontSize: 11, fontFamily: Typography.fontBody, color: Colors.onSurfaceVariant,
  },
  chevron: { padding: 4, flexShrink: 0 },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceContainerLow,
    paddingTop: Spacing.sm,
  },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainerLow,
  },
  actionBtnText: { fontSize: 13, fontFamily: Typography.fontBodyMedium, color: Colors.onSurface },
  actionBtnDelete: {
    flex: 0, paddingHorizontal: 14,
    backgroundColor: `${Colors.tertiaryFixed}50`,
  },
  bottomPad: { height: 120 },
});
