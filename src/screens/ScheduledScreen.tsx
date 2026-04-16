import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Task, Priority } from '../types';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';

import TopAppBar from '../components/TopAppBar';
import TaskCard from '../components/TaskCard';
import FAB from '../components/FAB';
import ConfirmDialog from '../components/ConfirmDialog';
import TaskFormModal from '../components/TaskFormModal';
import EmptyState from '../components/EmptyState';

// ── Date helpers ──────────────────────────────────────────────────────────────

function formatGroupDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function groupByDate(tasks: Task[]): { date: string; tasks: Task[] }[] {
  const map = new Map<string, Task[]>();
  for (const task of tasks) {
    const key = task.scheduledDate ?? 'no-date';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(task);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, tasks]) => ({ date, tasks }));
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function ScheduledScreen() {
  const { state, addTask, updateTask, deleteTask } = useApp();
  const { showToast } = useToast();

  const scheduled = state.tasks.filter(t => t.status === 'scheduled');
  const groups = groupByDate(scheduled);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [confirmComplete, setConfirmComplete] = useState<Task | null>(null);

  function openEdit(task: Task) {
    setEditingTask(task);
    setModalVisible(true);
  }

  function openAddNew() {
    setEditingTask(null);
    setModalVisible(true);
  }

  function handleSave(data: Partial<Task>) {
    if (editingTask) {
      updateTask({
        ...editingTask,
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
        scheduledDate: data.scheduledDate ?? editingTask.scheduledDate,
        scheduledTime: data.scheduledTime ?? editingTask.scheduledTime,
      });
      showToast({ message: 'Task updated', type: 'info' });
    } else {
      const { randomUUID } = require('expo-crypto');
      const scheduledDate = data.scheduledDate;
      addTask({
        id: randomUUID(),
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
        status: 'scheduled',
        scheduledDate,
        scheduledTime: data.scheduledTime,
        createdAt: new Date().toISOString(),
      });
      const label = scheduledDate ? `Scheduled for ${fmtDate(scheduledDate)}` : 'Task scheduled';
      showToast({ message: label, type: 'success' });
    }
    setModalVisible(false);
    setEditingTask(null);
  }

  function handleComplete(task: Task) {
    updateTask({ ...task, status: 'completed', completedAt: new Date().toISOString() });
    setConfirmComplete(null);
    showToast({ message: 'Moved to Completed', type: 'success' });
  }

  // No confirm dialog — delete immediately with undo
  function handleDelete(task: Task) {
    deleteTask(task.id);
    showToast({
      message: `"${task.title.length > 28 ? task.title.slice(0, 28) + '…' : task.title}" deleted`,
      type: 'danger',
      action: {
        label: 'Undo',
        onPress: () => addTask({ ...task }),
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
          <Text style={styles.headerSub}>UPCOMING</Text>
          <Text style={styles.headerTitle}>Scheduled</Text>
          <Text style={styles.headerCount}>
            {scheduled.length} task{scheduled.length !== 1 ? 's' : ''} planned
          </Text>
        </View>

        {groups.length === 0 ? (
          <EmptyState
            icon="calendar-blank-outline"
            title="Nothing scheduled"
            subtitle="Schedule tasks from the Home screen using the Schedule button."
          />
        ) : (
          groups.map(group => (
            <View key={group.date} style={styles.group}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupDate}>{formatGroupDate(group.date)}</Text>
                <View style={styles.groupCount}>
                  <Text style={styles.groupCountText}>{group.tasks.length} TASKS</Text>
                </View>
              </View>

              {group.tasks.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onCheck={() => setConfirmComplete(task)}
                  onEdit={() => openEdit(task)}
                  onDelete={() => handleDelete(task)}
                  onSchedule={undefined}
                />
              ))}
            </View>
          ))
        )}

        <View style={styles.bottomPad} />
      </ScrollView>

      <FAB onPress={openAddNew} />

      <TaskFormModal
        visible={modalVisible}
        mode={editingTask ? 'edit' : 'schedule'}
        initialTask={editingTask ?? undefined}
        onClose={() => { setModalVisible(false); setEditingTask(null); }}
        onSave={handleSave}
      />

      <ConfirmDialog
        visible={!!confirmComplete}
        title="Mark as Completed?"
        message={`Move "${confirmComplete?.title}" to the Completed bucket?`}
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={() => confirmComplete && handleComplete(confirmComplete)}
        onCancel={() => setConfirmComplete(null)}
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
  headerCount: {
    fontSize: 14,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurfaceVariant,
    marginTop: 4,
  },
  group: { marginBottom: Spacing.lg },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  groupDate: {
    fontSize: 11,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.outline,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  groupCount: {
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  groupCountText: {
    fontSize: 9,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  bottomPad: { height: 120 },
});
