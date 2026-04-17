import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Task } from '../types';
import { scheduleTaskReminder, cancelTaskReminder } from '../services/notifications';
import { Colors, Radius, Spacing, Typography, Shadow } from '../constants/theme';

import TopAppBar from '../components/TopAppBar';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

// ── Helpers ───────────────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `Done ${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Done ${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Done yesterday';
  if (days < 7) return `Done ${days} days ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function isRecent(iso: string): boolean {
  const diff = Date.now() - new Date(iso).getTime();
  return diff < 7 * 24 * 60 * 60 * 1000; // within 7 days
}

// ── Completed Card ────────────────────────────────────────────────────────────

interface CardProps {
  task: Task;
  faded?: boolean;
  onCheck: () => void;
  onDelete: () => void;
}

function CompletedCard({ task, faded, onCheck, onDelete }: CardProps) {
  return (
    <View style={[styles.card, faded && styles.cardFaded]}>
      <TouchableOpacity style={styles.checkboxWrap} onPress={onCheck} activeOpacity={0.7}>
        <View style={styles.checkbox}>
          <MaterialCommunityIcons name="check" size={16} color={Colors.onPrimary} />
        </View>
      </TouchableOpacity>

      <View style={styles.cardBody}>
        <Text style={[styles.taskTitle, faded && styles.taskTitleFaded]}>{task.title}</Text>
        {task.completedAt && (
          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="history" size={13} color={Colors.outline} />
            <Text style={styles.metaText}>{relativeTime(task.completedAt)}</Text>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.deleteBtn} onPress={onDelete} activeOpacity={0.7}>
        <MaterialCommunityIcons name="trash-can-outline" size={20} color={Colors.tertiary} />
      </TouchableOpacity>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function CompletedScreen() {
  const { state, updateTask, deleteTask, addTask } = useApp();
  const { showToast } = useToast();

  const completed = [...state.tasks.filter(t => t.status === 'completed')].sort(
    (a, b) => new Date(b.completedAt ?? 0).getTime() - new Date(a.completedAt ?? 0).getTime()
  );

  const recent = completed.filter(t => t.completedAt && isRecent(t.completedAt));
  const older = completed.filter(t => !t.completedAt || !isRecent(t.completedAt));

  const [confirmUnarchive, setConfirmUnarchive] = useState<Task | null>(null);

  function handleUnarchive(task: Task) {
    updateTask({
      ...task,
      status: 'unscheduled',
      completedAt: undefined,
      scheduledDate: undefined,
      scheduledTime: undefined,
    });
    setConfirmUnarchive(null);
    showToast({ message: 'Task restored to Home', type: 'success' });
  }

  // No confirm dialog — delete immediately with undo
  function handleDelete(task: Task) {
    if (task.notificationId) cancelTaskReminder(task.notificationId);
    deleteTask(task.id);
    showToast({
      message: `"${task.title.length > 28 ? task.title.slice(0, 28) + '…' : task.title}" deleted`,
      type: 'danger',
      action: {
        label: 'Undo',
        onPress: async () => {
          let notificationId: string | undefined;
          if (task.scheduledDate && task.scheduledTime) {
            const id = await scheduleTaskReminder(task.title, task.scheduledDate, task.scheduledTime);
            notificationId = id ?? undefined;
          }
          addTask({ ...task, notificationId });
        },
      },
    });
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
          <Text style={styles.headerSub}>ARCHIVE</Text>
          <Text style={styles.headerTitle}>Completed</Text>
          <Text style={styles.headerDesc}>
            Reflect on your achievements. These tasks have been successfully finished.
          </Text>
        </View>

        {completed.length === 0 ? (
          <EmptyState
            icon="check-circle-outline"
            title="No completed tasks"
            subtitle="Complete tasks from the Home or Scheduled screen."
          />
        ) : (
          <>
            {recent.length > 0 && (
              <View style={styles.group}>
                <View style={styles.groupHeader}>
                  <Text style={styles.groupLabel}>Recently Finished</Text>
                  <View style={styles.groupBadge}>
                    <Text style={styles.groupBadgeText}>{recent.length} Tasks</Text>
                  </View>
                </View>
                {recent.map(task => (
                  <CompletedCard
                    key={task.id}
                    task={task}
                    onCheck={() => setConfirmUnarchive(task)}
                    onDelete={() => handleDelete(task)}
                  />
                ))}
              </View>
            )}

            {older.length > 0 && (
              <View style={styles.group}>
                <Text style={[styles.groupLabel, styles.groupLabelFaded]}>Earlier</Text>
                {older.map(task => (
                  <CompletedCard
                    key={task.id}
                    task={task}
                    faded
                    onCheck={() => setConfirmUnarchive(task)}
                    onDelete={() => handleDelete(task)}
                  />
                ))}
              </View>
            )}
          </>
        )}

        <View style={styles.bottomPad} />
      </ScrollView>

      <ConfirmDialog
        visible={!!confirmUnarchive}
        title="Move to Unscheduled?"
        message={`Move "${confirmUnarchive?.title}" back to the Unscheduled bucket?`}
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={() => confirmUnarchive && handleUnarchive(confirmUnarchive)}
        onCancel={() => setConfirmUnarchive(null)}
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
    fontSize: 10,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.primary,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 36,
    fontFamily: Typography.fontHeadline,
    color: Colors.onSurface,
    letterSpacing: -0.5,
  },
  headerDesc: {
    fontSize: 14,
    fontFamily: Typography.fontBody,
    color: Colors.onSurfaceVariant,
    marginTop: 4,
    lineHeight: 20,
  },
  group: { marginBottom: Spacing.lg },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  groupLabel: {
    fontSize: 11,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.outline,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: Spacing.sm,
  },
  groupLabelFaded: { opacity: 0.6 },
  groupBadge: {
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  groupBadgeText: {
    fontSize: 9,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.primary,
  },
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadow.card,
  },
  cardFaded: { backgroundColor: Colors.surfaceContainerLow },
  checkboxWrap: { flexShrink: 0 },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1 },
  taskTitle: {
    fontSize: 16,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.onSurface,
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  taskTitleFaded: { opacity: 0.4 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  metaText: {
    fontSize: 11,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.outline,
  },
  deleteBtn: {
    padding: 6,
    flexShrink: 0,
  },
  bottomPad: { height: 120 },
});
