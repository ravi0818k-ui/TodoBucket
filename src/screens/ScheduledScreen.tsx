import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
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

type SortKey = 'none' | 'date-asc' | 'date-desc' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5';
type ViewMode = 'list' | 'calendar';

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

function toIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

// ── Calendar Grid ─────────────────────────────────────────────────────────────

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function CalendarGrid({
  month,
  tasksByDate,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
}: {
  month: Date;
  tasksByDate: Map<string, Task[]>;
  selectedDate: string | null;
  onSelectDate: (iso: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}) {
  const { width } = useWindowDimensions();
  const cellSize = Math.floor((width - Spacing.md * 2) / 7);

  const todayIso = toIso(new Date());
  const year = month.getFullYear();
  const mon = month.getMonth();

  const firstDay = new Date(year, mon, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, mon + 1, 0).getDate();

  const monthLabel = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Build grid cells: nulls for leading blanks, then day numbers
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <View style={calStyles.container}>
      {/* Month nav */}
      <View style={calStyles.nav}>
        <TouchableOpacity onPress={onPrevMonth} activeOpacity={0.7} style={calStyles.navBtn}>
          <MaterialCommunityIcons name="chevron-left" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <Text style={calStyles.monthLabel}>{monthLabel}</Text>
        <TouchableOpacity onPress={onNextMonth} activeOpacity={0.7} style={calStyles.navBtn}>
          <MaterialCommunityIcons name="chevron-right" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
      </View>

      {/* Day headers */}
      <View style={calStyles.weekRow}>
        {DAY_LABELS.map((d, i) => (
          <View key={i} style={[calStyles.dayHeader, { width: cellSize }]}>
            <Text style={calStyles.dayHeaderText}>{d}</Text>
          </View>
        ))}
      </View>

      {/* Weeks */}
      {weeks.map((week, wi) => (
        <View key={wi} style={calStyles.weekRow}>
          {week.map((day, di) => {
            if (!day) return <View key={di} style={{ width: cellSize, height: 52 }} />;
            const iso = `${year}-${String(mon + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const tasks = tasksByDate.get(iso) ?? [];
            const isToday = iso === todayIso;
            const isSelected = iso === selectedDate;
            const dots = tasks.slice(0, 3);

            return (
              <TouchableOpacity
                key={di}
                style={[calStyles.dayCell, { width: cellSize }]}
                onPress={() => onSelectDate(iso)}
                activeOpacity={0.7}
              >
                <View style={[
                  calStyles.dayCircle,
                  isToday && calStyles.todayCircle,
                  isSelected && calStyles.selectedCircle,
                ]}>
                  <Text style={[
                    calStyles.dayText,
                    isToday && calStyles.todayText,
                    isSelected && calStyles.selectedText,
                  ]}>
                    {day}
                  </Text>
                </View>
                <View style={calStyles.dotsRow}>
                  {dots.map((t, ti) => {
                    const tagColor = t.tags?.[0]
                      ? TAG_COLORS[t.tags[0] as TagName]?.dot
                      : null;
                    return (
                      <View
                        key={ti}
                        style={[calStyles.dot, { backgroundColor: tagColor ?? Colors.primary }]}
                      />
                    );
                  })}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function ScheduledScreen() {
  const { state, addTask, updateTask, deleteTask } = useApp();
  const { showToast } = useToast();

  // ── View mode ─────────────────────────────────────────────────────────────
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedCalDate, setSelectedCalDate] = useState<string | null>(null);

  // ── Filter + Sort ─────────────────────────────────────────────────────────
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortVisible, setSortVisible] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('none');
  const [activeTag, setActiveTag] = useState<TagName | null>(null);

  let scheduled = state.tasks.filter(t => t.status === 'scheduled');

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    scheduled = scheduled.filter(
      t =>
        t.title.toLowerCase().includes(q) ||
        (t.description?.toLowerCase().includes(q) ?? false)
    );
  }

  if (activeTag) {
    scheduled = scheduled.filter(t => t.tags?.includes(activeTag));
  }

  const isDateSort = sortKey === 'date-asc' || sortKey === 'date-desc';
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

  const groups = isDateSort ? [] : groupByDate(scheduled);

  function handleSortChip(key: SortKey) {
    setSortKey(prev => (prev === key ? 'p1' : key));
  }

  const totalScheduled = state.tasks.filter(t => t.status === 'scheduled').length;

  // Build tasksByDate map for calendar (uses all scheduled tasks, ignoring filters for dots)
  const allScheduled = state.tasks.filter(t => t.status === 'scheduled');
  const tasksByDate = new Map<string, Task[]>();
  for (const t of allScheduled) {
    if (t.scheduledDate) {
      if (!tasksByDate.has(t.scheduledDate)) tasksByDate.set(t.scheduledDate, []);
      tasksByDate.get(t.scheduledDate)!.push(t);
    }
  }

  // Tasks shown below calendar when a date is selected
  const calendarDayTasks = selectedCalDate
    ? (tasksByDate.get(selectedCalDate) ?? [])
    : [];

  // ── Modal state ───────────────────────────────────────────────────────────
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<TaskFormMode>('schedule');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [confirmComplete, setConfirmComplete] = useState<Task | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Task | null>(null);

  function openEdit(task: Task) {
    setEditingTask(task);
    setModalMode('schedule');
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
        tags: data.tags,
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
        tags: data.tags,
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
        tags: data.tags,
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
    setConfirmDelete(null);
    showToast({ message: `"${truncate(task.title)}" deleted`, type: 'danger' });
  }

  function renderCard(task: Task) {
    return (
      <TaskCard
        key={task.id}
        task={task}
        onCheck={() => setConfirmComplete(task)}
        onEdit={() => openEdit(task)}
        onDelete={() => setConfirmDelete(task)}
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
        {/* Header with view toggle */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerSub}>UPCOMING</Text>
            <Text style={styles.headerTitle}>Scheduled</Text>
          </View>
          <View style={styles.viewToggle}>
            <TouchableOpacity
              style={[styles.viewBtn, viewMode === 'list' && styles.viewBtnActive]}
              onPress={() => setViewMode('list')}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="view-list"
                size={18}
                color={viewMode === 'list' ? Colors.primary : Colors.onSurfaceVariant}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewBtn, viewMode === 'calendar' && styles.viewBtnActive]}
              onPress={() => setViewMode('calendar')}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="calendar-month"
                size={18}
                color={viewMode === 'calendar' ? Colors.primary : Colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── CALENDAR VIEW ─────────────────────────────────────────────── */}
        {viewMode === 'calendar' ? (
          <>
            <CalendarGrid
              month={calMonth}
              tasksByDate={tasksByDate}
              selectedDate={selectedCalDate}
              onSelectDate={iso => setSelectedCalDate(prev => prev === iso ? null : iso)}
              onPrevMonth={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
              onNextMonth={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
            />

            {selectedCalDate && (
              <View style={styles.calDaySection}>
                <Text style={styles.calDayLabel}>
                  {formatGroupDate(selectedCalDate).toUpperCase()}
                </Text>
                {calendarDayTasks.length === 0 ? (
                  <Text style={styles.calNoTasks}>No tasks scheduled</Text>
                ) : (
                  calendarDayTasks.map(t => renderCard(t))
                )}
              </View>
            )}

            {!selectedCalDate && (
              <Text style={styles.calHint}>Tap a date to see tasks</Text>
            )}
          </>
        ) : (
          /* ── LIST VIEW ──────────────────────────────────────────────── */
          <>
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
              flatSorted.map(task => renderCard(task))
            ) : (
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
          </>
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

// ── Calendar styles ───────────────────────────────────────────────────────────

const calStyles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.md,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  navBtn: {
    padding: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  monthLabel: {
    fontSize: 15,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.onSurface,
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayHeader: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  dayHeaderText: {
    fontSize: 11,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.outline,
    letterSpacing: 0.5,
  },
  dayCell: {
    alignItems: 'center',
    paddingVertical: 4,
    height: 52,
  },
  dayCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayCircle: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  selectedCircle: {
    backgroundColor: Colors.primary,
  },
  dayText: {
    fontSize: 13,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurface,
  },
  todayText: {
    color: Colors.primary,
    fontFamily: Typography.fontBodySemiBold,
  },
  selectedText: {
    color: Colors.onPrimary,
    fontFamily: Typography.fontBodySemiBold,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 2,
    height: 6,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
});

// ── Screen styles ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md, flexGrow: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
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
  viewToggle: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 6,
  },
  viewBtn: {
    padding: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainerLow,
  },
  viewBtnActive: {
    backgroundColor: Colors.primaryFixed,
  },
  calDaySection: {
    marginTop: Spacing.sm,
  },
  calDayLabel: {
    fontSize: 10,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.outline,
    letterSpacing: 1.2,
    marginBottom: Spacing.sm,
  },
  calNoTasks: {
    fontSize: 14,
    fontFamily: Typography.fontBody,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
  calHint: {
    fontSize: 13,
    fontFamily: Typography.fontBody,
    color: Colors.outline,
    textAlign: 'center',
    marginTop: Spacing.md,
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
