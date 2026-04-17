import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Task, Priority } from '../types';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import { scheduleTaskReminder, cancelTaskReminder } from '../services/notifications';

import TopAppBar from '../components/TopAppBar';
import TaskCard from '../components/TaskCard';
import FAB from '../components/FAB';
import ConfirmDialog from '../components/ConfirmDialog';
import TaskFormModal, { TaskFormMode } from '../components/TaskFormModal';
import EmptyState from '../components/EmptyState';

type SortKey = 'none' | 'date-asc' | 'date-desc' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5';

// ── Helpers ───────────────────────────────────────────────────────────────────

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

function truncate(s: string, n = 28): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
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

  // ── Filter + Sort ─────────────────────────────────────────────────────────
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortVisible, setSortVisible] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('none');

  let scheduled = state.tasks.filter(t => t.status === 'scheduled');

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    scheduled = scheduled.filter(
      t =>
        t.title.toLowerCase().includes(q) ||
        (t.description?.toLowerCase().includes(q) ?? false)
    );
  }

  // Date sorts: apply on the flat list (groups are suppressed)
  // Priority sort: applied within each group
  const isDateSort = sortKey === 'date-asc' || sortKey === 'date-desc';

  // Priority filter — applies to both flat and grouped views
  const priorityMap: Record<string, number> = { p1: 1, p2: 2, p3: 3, p4: 4, p5: 5 };
  const activePriority = priorityMap[sortKey];
  if (activePriority !== undefined) {
    scheduled = scheduled.filter(t => t.priority === activePriority);
  }

  let flatSorted: Task[] = [];
  if (isDateSort) {
    flatSorted = [...scheduled].sort((a, b) => {
      const da = a.scheduledDate ?? '';
      const db = b.scheduledDate ?? '';
      return sortKey === 'date-asc' ? da.localeCompare(db) : db.localeCompare(da);
    });
  }

  // Grouped view for default / priority filter
  const groups = isDateSort ? [] : groupByDate(scheduled);

  function handleSortChip(key: SortKey) {
    setSortKey(prev => (prev === key ? 'p1' : key));
  }

  const totalScheduled = state.tasks.filter(t => t.status === 'scheduled').length;

  // ── Modal state ───────────────────────────────────────────────────────────
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<TaskFormMode>('schedule');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [confirmComplete, setConfirmComplete] = useState<Task | null>(null);

  function openEdit(task: Task) {
    setEditingTask(task);
    setModalMode('edit');
    setModalVisible(true);
  }

  function openReschedule(task: Task) {
    setEditingTask(task);
    setModalMode('schedule');
    setModalVisible(true);
  }

  function openAddNew() {
    setEditingTask(null);
    setModalMode('schedule');
    setModalVisible(true);
  }

  async function handleSave(data: Partial<Task>) {
    if (editingTask && modalMode === 'edit') {
      updateTask({
        ...editingTask,
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
      });
      showToast({ message: 'Task updated', type: 'info' });
    } else if (editingTask && modalMode === 'schedule') {
      if (editingTask.notificationId) cancelTaskReminder(editingTask.notificationId);
      let notificationId: string | undefined;
      if (data.scheduledDate && data.scheduledTime) {
        const id = await scheduleTaskReminder(data.title!, data.scheduledDate, data.scheduledTime);
        notificationId = id ?? undefined;
      }
      updateTask({
        ...editingTask,
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
        scheduledDate: data.scheduledDate ?? editingTask.scheduledDate,
        scheduledTime: data.scheduledTime,
        notificationId,
      });
      const label = data.scheduledDate ? `Rescheduled to ${fmtDate(data.scheduledDate)}` : 'Task rescheduled';
      showToast({ message: label, type: 'success' });
    } else {
      const { randomUUID } = require('expo-crypto');
      let notificationId: string | undefined;
      if (data.scheduledDate && data.scheduledTime) {
        const id = await scheduleTaskReminder(data.title!, data.scheduledDate, data.scheduledTime);
        notificationId = id ?? undefined;
      }
      addTask({
        id: randomUUID(),
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
        status: 'scheduled',
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        notificationId,
        createdAt: new Date().toISOString(),
      });
      const label = data.scheduledDate ? `Scheduled for ${fmtDate(data.scheduledDate)}` : 'Task scheduled';
      showToast({ message: label, type: 'success' });
    }
    setModalVisible(false);
    setEditingTask(null);
  }

  function handleComplete(task: Task) {
    if (task.notificationId) cancelTaskReminder(task.notificationId);
    updateTask({ ...task, status: 'completed', completedAt: new Date().toISOString(), notificationId: undefined });
    setConfirmComplete(null);
    showToast({ message: 'Moved to Completed', type: 'success' });
  }

  function handleDelete(task: Task) {
    if (task.notificationId) cancelTaskReminder(task.notificationId);
    deleteTask(task.id);
    showToast({
      message: `"${truncate(task.title)}" deleted`,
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

  // ── Shared task card renderer ─────────────────────────────────────────────

  function renderCard(task: Task) {
    return (
      <TaskCard
        key={task.id}
        task={task}
        onCheck={() => setConfirmComplete(task)}
        onEdit={() => openEdit(task)}
        onDelete={() => handleDelete(task)}
        onReschedule={() => openReschedule(task)}
      />
    );
  }

  const isEmpty = isDateSort ? flatSorted.length === 0 : groups.length === 0;

  return (
    <View style={styles.screen}>
      <TopAppBar showMenu showSettings />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.headerSub}>UPCOMING</Text>
          <Text style={styles.headerTitle}>Scheduled</Text>
        </View>

        {/* Controls row */}
        <View style={styles.controlsRow}>
          <Text style={styles.taskCount}>
            {totalScheduled} task{totalScheduled !== 1 ? 's' : ''} planned
          </Text>
          <View style={styles.controlBtns}>
            <TouchableOpacity
              style={[styles.controlBtn, sortVisible && styles.controlBtnActive]}
              onPress={() => {
                if (sortVisible) {
                  setSortVisible(false);
                  setSortKey('none');
                } else {
                  setSortVisible(true);
                  setSortKey('p1');
                }
              }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="sort-variant"
                size={18}
                color={sortVisible ? Colors.primary : Colors.onSurfaceVariant}
              />
              <Text style={[styles.controlBtnLabel, sortVisible && styles.controlBtnLabelActive]}>
                Sort
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.controlBtn, searchVisible && styles.controlBtnActive]}
              onPress={() => {
                setSearchVisible(v => !v);
                if (searchVisible) setSearchQuery('');
              }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="magnify"
                size={18}
                color={searchVisible ? Colors.primary : Colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Sort chips */}
        {sortVisible && (
          <View style={styles.sortChips}>
            <SortChip label="Date ↑"  active={sortKey === 'date-asc'}  onPress={() => handleSortChip('date-asc')} />
            <SortChip label="Date ↓"  active={sortKey === 'date-desc'} onPress={() => handleSortChip('date-desc')} />
            <SortChip label="P1" active={sortKey === 'p1'} onPress={() => handleSortChip('p1')} />
            <SortChip label="P2" active={sortKey === 'p2'} onPress={() => handleSortChip('p2')} />
            <SortChip label="P3" active={sortKey === 'p3'} onPress={() => handleSortChip('p3')} />
            <SortChip label="P4" active={sortKey === 'p4'} onPress={() => handleSortChip('p4')} />
            <SortChip label="P5" active={sortKey === 'p5'} onPress={() => handleSortChip('p5')} />
          </View>
        )}

        {/* Search bar */}
        {searchVisible && (
          <View style={styles.searchBar}>
            <MaterialCommunityIcons name="magnify" size={18} color={Colors.outline} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by title or description…"
              placeholderTextColor={Colors.outline}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                <MaterialCommunityIcons name="close-circle" size={18} color={Colors.outline} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {isEmpty ? (
          <EmptyState
            icon="calendar-blank-outline"
            title={searchQuery ? 'No results found' : 'Nothing scheduled'}
            subtitle={
              searchQuery
                ? 'Try a different search term.'
                : 'Schedule tasks from the Home screen using the Schedule button.'
            }
          />
        ) : isDateSort ? (
          /* Flat list for date sort */
          flatSorted.map(task => renderCard(task))
        ) : (
          /* Grouped view for default / priority sort */
          groups.map(group => (
            <View key={group.date} style={styles.group}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupDate}>{formatGroupDate(group.date)}</Text>
                <View style={styles.groupCount}>
                  <Text style={styles.groupCountText}>{group.tasks.length} TASKS</Text>
                </View>
              </View>
              {group.tasks.map(task => renderCard(task))}
            </View>
          ))
        )}

        <View style={styles.bottomPad} />
      </ScrollView>

      <FAB onPress={openAddNew} />

      <TaskFormModal
        visible={modalVisible}
        mode={modalMode}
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

// ── Sort chip ─────────────────────────────────────────────────────────────────

function SortChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md, flexGrow: 1 },
  header: { marginBottom: Spacing.sm },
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
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: Spacing.sm,
  },
  taskCount: {
    fontSize: 13,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurfaceVariant,
  },
  controlBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  controlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  controlBtnActive: {
    backgroundColor: Colors.primaryFixed,
  },
  controlBtnLabel: {
    fontSize: 12,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurfaceVariant,
  },
  controlBtnLabelActive: {
    color: Colors.primary,
    fontFamily: Typography.fontBodySemiBold,
  },
  sortChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  chipActive: {
    backgroundColor: Colors.primaryFixed,
    borderColor: Colors.primary,
  },
  chipLabel: {
    fontSize: 13,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurfaceVariant,
  },
  chipLabelActive: {
    color: Colors.primary,
    fontFamily: Typography.fontBodySemiBold,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: Typography.fontBody,
    color: Colors.onSurface,
    padding: 0,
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
