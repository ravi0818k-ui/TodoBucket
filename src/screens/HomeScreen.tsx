import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { randomUUID } from 'expo-crypto';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Task, Priority } from '../types';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import { scheduleTaskReminder, cancelTaskReminder } from '../services/notifications';
import { TAGS, TAG_COLORS, TagName } from '../constants/tags';

import TopAppBar from '../components/TopAppBar';
import TaskCard from '../components/TaskCard';
import FAB from '../components/FAB';
import ConfirmDialog from '../components/ConfirmDialog';
import TaskFormModal, { TaskFormMode } from '../components/TaskFormModal';
import EmptyState from '../components/EmptyState';
import { BottomTabParamList } from '../navigation/BottomTabNavigator';

type NavProp = BottomTabNavigationProp<BottomTabParamList>;
type SortKey = 'none' | 'date-asc' | 'date-desc' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5';

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function truncate(s: string, n = 28): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
}

export default function HomeScreen() {
  const { state, addTask, updateTask, deleteTask } = useApp();
  const { showToast } = useToast();
  const navigation = useNavigation<NavProp>();

  // ── Filter + Sort ─────────────────────────────────────────────────────────
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortVisible, setSortVisible] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('none');
  const [activeTag, setActiveTag] = useState<TagName | null>(null);

  let unscheduled = state.tasks.filter(t => t.status === 'unscheduled');

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    unscheduled = unscheduled.filter(
      t =>
        t.title.toLowerCase().includes(q) ||
        (t.description?.toLowerCase().includes(q) ?? false)
    );
  }

  if (sortKey === 'date-asc') {
    unscheduled = [...unscheduled].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  } else if (sortKey === 'date-desc') {
    unscheduled = [...unscheduled].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } else if (sortKey === 'p1') {
    unscheduled = unscheduled.filter(t => t.priority === 1);
  } else if (sortKey === 'p2') {
    unscheduled = unscheduled.filter(t => t.priority === 2);
  } else if (sortKey === 'p3') {
    unscheduled = unscheduled.filter(t => t.priority === 3);
  } else if (sortKey === 'p4') {
    unscheduled = unscheduled.filter(t => t.priority === 4);
  } else if (sortKey === 'p5') {
    unscheduled = unscheduled.filter(t => t.priority === 5);
  }

  if (activeTag) {
    unscheduled = unscheduled.filter(t => t.tags?.includes(activeTag));
  }

  function handleSortChip(key: SortKey) {
    setSortKey(prev => (prev === key ? 'p1' : key));
  }

  // ── Modal state ───────────────────────────────────────────────────────────
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<TaskFormMode>('add');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [confirmComplete, setConfirmComplete] = useState<Task | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Task | null>(null);

  function openAdd() {
    setEditingTask(null);
    setModalMode('add');
    setModalVisible(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setModalMode('edit');
    setModalVisible(true);
  }

  function openSchedule(task: Task) {
    setEditingTask(task);
    setModalMode('schedule');
    setModalVisible(true);
  }

  async function handleSave(data: Partial<Task>) {
    if (modalMode === 'add') {
      addTask({
        id: randomUUID(),
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
        tags: data.tags,
        status: 'unscheduled',
        createdAt: new Date().toISOString(),
      });
      showToast({ message: 'Task added', type: 'success' });
    } else if (modalMode === 'edit' && editingTask) {
      updateTask({
        ...editingTask,
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
        tags: data.tags,
      });
      showToast({ message: 'Task updated', type: 'info' });
    } else if (modalMode === 'schedule' && editingTask) {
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
        status: 'scheduled',
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        notificationId,
      });
      const label = data.scheduledDate ? `Scheduled for ${fmtDate(data.scheduledDate)}` : 'Task scheduled';
      showToast({ message: label, type: 'success' });
      navigation.navigate('Scheduled');
    }
    setModalVisible(false);
  }

  function handleComplete(task: Task) {
    if (task.notificationId) cancelTaskReminder(task.notificationId);
    updateTask({ ...task, status: 'completed', completedAt: new Date().toISOString(), notificationId: undefined });
    setConfirmComplete(null);
    showToast({ message: 'Moved to Completed', type: 'success' });
  }

  async function handleDelete(task: Task) {
    if (task.notificationId) cancelTaskReminder(task.notificationId);
    deleteTask(task.id);
    setConfirmDelete(null);
    showToast({ message: `"${truncate(task.title)}" deleted`, type: 'danger' });
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const totalUnscheduled = state.tasks.filter(t => t.status === 'unscheduled').length;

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
          <Text style={styles.headerDate}>{today.toUpperCase()}</Text>
          <Text style={styles.headerTitle}>Today's Focus</Text>
        </View>

        {/* Controls row */}
        <View style={styles.controlsRow}>
          <Text style={styles.taskCount}>
            {totalUnscheduled} task{totalUnscheduled !== 1 ? 's' : ''}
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

        {/* Tag filter strip */}
        <View style={styles.tagStripWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tagStripContent}
          >
            <TouchableOpacity
              style={[styles.tagFilterChip, !activeTag && styles.tagFilterChipAll]}
              onPress={() => setActiveTag(null)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tagFilterLabel, !activeTag && styles.tagFilterLabelAll]}>All</Text>
            </TouchableOpacity>
            {TAGS.map(tag => {
              const colors = TAG_COLORS[tag];
              const active = activeTag === tag;
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagFilterChip, active && { backgroundColor: colors.bg, borderColor: colors.dot }]}
                  onPress={() => setActiveTag(prev => prev === tag ? null : tag)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.tagFilterDot, { backgroundColor: colors.dot }]} />
                  <Text style={[styles.tagFilterLabel, active && { color: colors.text, fontFamily: Typography.fontBodySemiBold }]}>
                    {tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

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

        {unscheduled.length === 0 ? (
          <EmptyState
            icon="checkbox-blank-circle-outline"
            title={searchQuery ? 'No results found' : 'All clear!'}
            subtitle={searchQuery ? 'Try a different search term.' : 'Tap the + button to add your first task.'}
          />
        ) : (
          unscheduled.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onCheck={() => setConfirmComplete(task)}
              onEdit={() => openEdit(task)}
              onDelete={() => setConfirmDelete(task)}
              onSchedule={() => openSchedule(task)}
            />
          ))
        )}

        <View style={styles.bottomPad} />
      </ScrollView>

      <FAB onPress={openAdd} />

      <TaskFormModal
        visible={modalVisible}
        mode={modalMode}
        initialTask={editingTask ?? undefined}
        onClose={() => setModalVisible(false)}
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
      <ConfirmDialog
        visible={!!confirmDelete}
        title="Delete Task?"
        message={`Are you sure you want to delete "${confirmDelete?.title}"?`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={() => confirmDelete && handleDelete(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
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
  headerDate: {
    fontSize: 10,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.outline,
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
  tagStripWrapper: {
    height: 38,
    marginBottom: Spacing.sm,
  },
  tagStripContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 4,
  },
  tagFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  tagFilterChipAll: {
    backgroundColor: Colors.primaryFixed,
    borderColor: Colors.primary,
  },
  tagFilterDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  tagFilterLabel: {
    fontSize: 12,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurfaceVariant,
  },
  tagFilterLabelAll: {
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
  bottomPad: { height: 120 },
});
