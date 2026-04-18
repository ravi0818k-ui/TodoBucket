import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { Task, Priority } from '../types';
import { Spacing, Typography, Radius } from '../constants/theme';
import { AppColors } from '../constants/themes';
import { scheduleTaskReminder, cancelTaskReminder } from '../services/notifications';

import TopAppBar from '../components/TopAppBar';
import TaskCard from '../components/TaskCard';
import FAB from '../components/FAB';
import ConfirmDialog from '../components/ConfirmDialog';
import TaskFormModal, { TaskFormMode } from '../components/TaskFormModal';
import EmptyState from '../components/EmptyState';

type SortKey = 'none' | 'date-asc' | 'date-desc' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5';
type ViewMode = 'list' | 'calendar';
type ActiveTag = string | null;

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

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
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([date, tasks]) => ({ date, tasks }));
}

function SortChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <TouchableOpacity style={[styles.chip, active && styles.chipActive]} onPress={onPress} activeOpacity={0.7}>
      <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function CalendarGrid({ month, tasksByDate, selectedDate, onSelectDate, onPrevMonth, onNextMonth }: {
  month: Date; tasksByDate: Map<string, Task[]>; selectedDate: string | null;
  onSelectDate: (iso: string) => void; onPrevMonth: () => void; onNextMonth: () => void;
}) {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const { state } = useApp();
  const styles = useMemo(() => createCalStyles(colors), [colors]);
  const cellSize = Math.floor((width - Spacing.md * 2) / 7);
  const todayIso = toIso(new Date());
  const year = month.getFullYear();
  const mon = month.getMonth();
  const firstDay = new Date(year, mon, 1).getDay();
  const daysInMonth = new Date(year, mon + 1, 0).getDate();
  const monthLabel = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const cells: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <View style={styles.container}>
      <View style={styles.nav}>
        <TouchableOpacity onPress={onPrevMonth} activeOpacity={0.7} style={styles.navBtn}>
          <MaterialCommunityIcons name="chevron-left" size={22} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <TouchableOpacity onPress={onNextMonth} activeOpacity={0.7} style={styles.navBtn}>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.onSurface} />
        </TouchableOpacity>
      </View>
      <View style={styles.weekRow}>
        {DAY_LABELS.map((d, i) => (
          <View key={i} style={[styles.dayHeader, { width: cellSize }]}>
            <Text style={styles.dayHeaderText}>{d}</Text>
          </View>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={styles.weekRow}>
          {week.map((day, di) => {
            if (!day) return <View key={di} style={{ width: cellSize, height: 52 }} />;
            const iso = `${year}-${String(mon + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const tasks = tasksByDate.get(iso) ?? [];
            const isToday = iso === todayIso;
            const isSelected = iso === selectedDate;
            const dots = tasks.slice(0, 3);
            return (
              <TouchableOpacity key={di} style={[styles.dayCell, { width: cellSize }]} onPress={() => onSelectDate(iso)} activeOpacity={0.7}>
                <View style={[styles.dayCircle, isToday && styles.todayCircle, isSelected && styles.selectedCircle]}>
                  <Text style={[styles.dayText, isToday && styles.todayText, isSelected && styles.selectedText]}>{day}</Text>
                </View>
                <View style={styles.dotsRow}>
                  {dots.map((t, ti) => {
                    const tagColor = t.tags?.[0] ? state.customTags.find(ct => ct.name === t.tags![0])?.color : null;
                    return <View key={ti} style={[styles.dot, { backgroundColor: tagColor ?? colors.primary }]} />;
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

export default function ScheduledScreen() {
  const { state, addTask, updateTask, deleteTask } = useApp();
  const { showToast } = useToast();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selectedCalDate, setSelectedCalDate] = useState<string | null>(null);

  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortVisible, setSortVisible] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('none');
  const [activeTag, setActiveTag] = useState<ActiveTag>(null);

  let scheduled = state.tasks.filter(t => t.status === 'scheduled');
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    scheduled = scheduled.filter(t => t.title.toLowerCase().includes(q) || (t.description?.toLowerCase().includes(q) ?? false));
  }
  if (activeTag) scheduled = scheduled.filter(t => t.tags?.includes(activeTag));

  const isDateSort = sortKey === 'date-asc' || sortKey === 'date-desc';
  const priorityMap: Record<string, number> = { p1: 1, p2: 2, p3: 3, p4: 4, p5: 5 };
  const activePriority = priorityMap[sortKey];
  if (activePriority !== undefined) scheduled = scheduled.filter(t => t.priority === activePriority);

  let flatSorted: Task[] = [];
  if (isDateSort) {
    flatSorted = [...scheduled].sort((a, b) => {
      const da = a.scheduledDate ?? '', db = b.scheduledDate ?? '';
      return sortKey === 'date-asc' ? da.localeCompare(db) : db.localeCompare(da);
    });
  }
  const groups = isDateSort ? [] : groupByDate(scheduled);
  function handleSortChip(key: SortKey) { setSortKey(prev => (prev === key ? 'p1' : key)); }

  const totalScheduled = state.tasks.filter(t => t.status === 'scheduled').length;
  const allScheduled = state.tasks.filter(t => t.status === 'scheduled');
  const tasksByDate = new Map<string, Task[]>();
  for (const t of allScheduled) {
    if (t.scheduledDate) {
      if (!tasksByDate.has(t.scheduledDate)) tasksByDate.set(t.scheduledDate, []);
      tasksByDate.get(t.scheduledDate)!.push(t);
    }
  }
  const calendarDayTasks = selectedCalDate ? (tasksByDate.get(selectedCalDate) ?? []) : [];

  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<TaskFormMode>('schedule');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [confirmComplete, setConfirmComplete] = useState<Task | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Task | null>(null);

  function openEdit(task: Task) { setEditingTask(task); setModalMode('schedule'); setModalVisible(true); }
  function openReschedule(task: Task) { setEditingTask(task); setModalMode('schedule'); setModalVisible(true); }
  function openAddNew() { setEditingTask(null); setModalMode('schedule'); setModalVisible(true); }

  async function handleSave(data: Partial<Task>) {
    if (editingTask && modalMode === 'edit') {
      updateTask({ ...editingTask, title: data.title!, description: data.description, priority: data.priority as Priority | undefined, tags: data.tags });
      showToast({ message: 'Task updated', type: 'info' });
    } else if (editingTask && modalMode === 'schedule') {
      if (editingTask.notificationId) cancelTaskReminder(editingTask.notificationId);
      let notificationId: string | undefined;
      if (data.scheduledDate && data.scheduledTime) {
        const id = await scheduleTaskReminder(data.title!, data.scheduledDate, data.scheduledTime);
        notificationId = id ?? undefined;
      }
      updateTask({ ...editingTask, title: data.title!, description: data.description, priority: data.priority as Priority | undefined, tags: data.tags, scheduledDate: data.scheduledDate ?? editingTask.scheduledDate, scheduledTime: data.scheduledTime, notificationId });
      showToast({ message: data.scheduledDate ? `Rescheduled to ${fmtDate(data.scheduledDate)}` : 'Task rescheduled', type: 'success' });
    } else {
      const { randomUUID } = require('expo-crypto');
      let notificationId: string | undefined;
      if (data.scheduledDate && data.scheduledTime) {
        const id = await scheduleTaskReminder(data.title!, data.scheduledDate, data.scheduledTime);
        notificationId = id ?? undefined;
      }
      addTask({ id: randomUUID(), title: data.title!, description: data.description, priority: data.priority as Priority | undefined, tags: data.tags, status: 'scheduled', scheduledDate: data.scheduledDate, scheduledTime: data.scheduledTime, notificationId, createdAt: new Date().toISOString() });
      showToast({ message: data.scheduledDate ? `Scheduled for ${fmtDate(data.scheduledDate)}` : 'Task scheduled', type: 'success' });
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
    return <TaskCard key={task.id} task={task} onCheck={() => setConfirmComplete(task)} onEdit={() => openEdit(task)} onDelete={() => setConfirmDelete(task)} onReschedule={() => openReschedule(task)} />;
  }

  const isEmpty = isDateSort ? flatSorted.length === 0 : groups.length === 0;

  return (
    <View style={styles.screen}>
      <TopAppBar showMenu showSettings />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerSub}>UPCOMING</Text>
            <Text style={styles.headerTitle}>Scheduled</Text>
          </View>
          <View style={styles.viewToggle}>
            <TouchableOpacity style={[styles.viewBtn, viewMode === 'list' && styles.viewBtnActive]} onPress={() => setViewMode('list')} activeOpacity={0.7}>
              <MaterialCommunityIcons name="view-list" size={18} color={viewMode === 'list' ? colors.primary : colors.onSurfaceVariant} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.viewBtn, viewMode === 'calendar' && styles.viewBtnActive]} onPress={() => setViewMode('calendar')} activeOpacity={0.7}>
              <MaterialCommunityIcons name="calendar-month" size={18} color={viewMode === 'calendar' ? colors.primary : colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>
        </View>

        {viewMode === 'calendar' ? (
          <>
            <CalendarGrid month={calMonth} tasksByDate={tasksByDate} selectedDate={selectedCalDate}
              onSelectDate={iso => setSelectedCalDate(prev => prev === iso ? null : iso)}
              onPrevMonth={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
              onNextMonth={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
            />
            {selectedCalDate && (
              <View style={styles.calDaySection}>
                <Text style={styles.calDayLabel}>{formatGroupDate(selectedCalDate).toUpperCase()}</Text>
                {calendarDayTasks.length === 0 ? <Text style={styles.calNoTasks}>No tasks scheduled</Text> : calendarDayTasks.map(t => renderCard(t))}
              </View>
            )}
            {!selectedCalDate && <Text style={styles.calHint}>Tap a date to see tasks</Text>}
          </>
        ) : (
          <>
            <View style={styles.controlsRow}>
              <Text style={styles.taskCount}>{totalScheduled} task{totalScheduled !== 1 ? 's' : ''} planned</Text>
              <View style={styles.controlBtns}>
                <TouchableOpacity style={[styles.controlBtn, sortVisible && styles.controlBtnActive]} onPress={() => { if (sortVisible) { setSortVisible(false); setSortKey('none'); } else { setSortVisible(true); setSortKey('p1'); } }} activeOpacity={0.7}>
                  <MaterialCommunityIcons name="sort-variant" size={18} color={sortVisible ? colors.primary : colors.onSurfaceVariant} />
                  <Text style={[styles.controlBtnLabel, sortVisible && styles.controlBtnLabelActive]}>Sort</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.controlBtn, searchVisible && styles.controlBtnActive]} onPress={() => { setSearchVisible(v => !v); if (searchVisible) setSearchQuery(''); }} activeOpacity={0.7}>
                  <MaterialCommunityIcons name="magnify" size={18} color={searchVisible ? colors.primary : colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            </View>

            {sortVisible && (
              <View style={styles.sortChips}>
                <SortChip label="Date ↑" active={sortKey === 'date-asc'} onPress={() => handleSortChip('date-asc')} />
                <SortChip label="Date ↓" active={sortKey === 'date-desc'} onPress={() => handleSortChip('date-desc')} />
                <SortChip label="P1" active={sortKey === 'p1'} onPress={() => handleSortChip('p1')} />
                <SortChip label="P2" active={sortKey === 'p2'} onPress={() => handleSortChip('p2')} />
                <SortChip label="P3" active={sortKey === 'p3'} onPress={() => handleSortChip('p3')} />
                <SortChip label="P4" active={sortKey === 'p4'} onPress={() => handleSortChip('p4')} />
                <SortChip label="P5" active={sortKey === 'p5'} onPress={() => handleSortChip('p5')} />
              </View>
            )}

            <View style={styles.tagStripWrapper}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagStripContent}>
                <TouchableOpacity style={[styles.tagFilterChip, !activeTag && styles.tagFilterChipAll]} onPress={() => setActiveTag(null)} activeOpacity={0.7}>
                  <Text style={[styles.tagFilterLabel, !activeTag && styles.tagFilterLabelAll]}>All</Text>
                </TouchableOpacity>
                {state.customTags.map(tag => {
                  const active = activeTag === tag.name;
                  return (
                    <TouchableOpacity key={tag.id} style={[styles.tagFilterChip, active && { backgroundColor: tag.color + '1a', borderColor: tag.color }]} onPress={() => setActiveTag(prev => prev === tag.name ? null : tag.name)} activeOpacity={0.7}>
                      <View style={[styles.tagFilterDot, { backgroundColor: tag.color }]} />
                      <Text style={[styles.tagFilterLabel, active && { color: tag.color, fontFamily: Typography.fontBodySemiBold }]}>{tag.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {searchVisible && (
              <View style={styles.searchBar}>
                <MaterialCommunityIcons name="magnify" size={18} color={colors.outline} />
                <TextInput style={styles.searchInput} placeholder="Search by title or description…" placeholderTextColor={colors.outline} value={searchQuery} onChangeText={setSearchQuery} autoFocus returnKeyType="search" />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                    <MaterialCommunityIcons name="close-circle" size={18} color={colors.outline} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {isEmpty ? (
              <EmptyState icon="calendar-blank-outline" title={searchQuery ? 'No results found' : 'Nothing scheduled'} subtitle={searchQuery ? 'Try a different search term.' : 'Schedule tasks from the Home screen using the Schedule button.'} />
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

      <TaskFormModal visible={modalVisible} mode={modalMode} initialTask={editingTask ?? undefined} onClose={() => { setModalVisible(false); setEditingTask(null); }} onSave={handleSave} />
      <ConfirmDialog visible={!!confirmComplete} title="Mark as Completed?" message={`Move "${confirmComplete?.title}" to the Completed bucket?`} confirmLabel="Yes" cancelLabel="No" onConfirm={() => confirmComplete && handleComplete(confirmComplete)} onCancel={() => setConfirmComplete(null)} />
      <ConfirmDialog visible={!!confirmDelete} title="Delete Task?" message={`Are you sure you want to delete "${confirmDelete?.title}"?`} confirmLabel="Delete" cancelLabel="Cancel" onConfirm={() => confirmDelete && handleDelete(confirmDelete)} onCancel={() => setConfirmDelete(null)} />
    </View>
  );
}

function createCalStyles(c: AppColors) {
  return StyleSheet.create({
    container: { backgroundColor: c.surfaceContainerLowest, borderRadius: Radius.xl, paddingVertical: Spacing.md, marginBottom: Spacing.md },
    nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.md, marginBottom: Spacing.sm },
    navBtn: { padding: 4, borderRadius: Radius.full, backgroundColor: c.surfaceContainerLow },
    monthLabel: { fontSize: 15, fontFamily: Typography.fontBodySemiBold, color: c.onSurface },
    weekRow: { flexDirection: 'row' },
    dayHeader: { alignItems: 'center', paddingVertical: 6 },
    dayHeaderText: { fontSize: 11, fontFamily: Typography.fontBodySemiBold, color: c.outline, letterSpacing: 0.5 },
    dayCell: { alignItems: 'center', paddingVertical: 4, height: 52 },
    dayCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    todayCircle: { borderWidth: 1.5, borderColor: c.primary },
    selectedCircle: { backgroundColor: c.primary },
    dayText: { fontSize: 13, fontFamily: Typography.fontBodyMedium, color: c.onSurface },
    todayText: { color: c.primary, fontFamily: Typography.fontBodySemiBold },
    selectedText: { color: c.onPrimary, fontFamily: Typography.fontBodySemiBold },
    dotsRow: { flexDirection: 'row', gap: 3, marginTop: 2, height: 6 },
    dot: { width: 5, height: 5, borderRadius: 3 },
  });
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    scroll: { flex: 1 },
    content: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md, flexGrow: 1 },
    headerRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: Spacing.sm },
    headerSub: { fontSize: 10, fontFamily: Typography.fontBodySemiBold, color: c.primary, letterSpacing: 1.5, marginBottom: 4 },
    headerTitle: { fontSize: 36, fontFamily: Typography.fontHeadline, color: c.onSurface, letterSpacing: -0.5 },
    viewToggle: { flexDirection: 'row', gap: 4, marginBottom: 6 },
    viewBtn: { padding: 8, borderRadius: Radius.md, backgroundColor: c.surfaceContainerLow },
    viewBtnActive: { backgroundColor: c.primaryFixed },
    calDaySection: { marginTop: Spacing.sm },
    calDayLabel: { fontSize: 10, fontFamily: Typography.fontBodySemiBold, color: c.outline, letterSpacing: 1.2, marginBottom: Spacing.sm },
    calNoTasks: { fontSize: 14, fontFamily: Typography.fontBody, color: c.onSurfaceVariant, textAlign: 'center', paddingVertical: Spacing.lg },
    calHint: { fontSize: 13, fontFamily: Typography.fontBody, color: c.outline, textAlign: 'center', marginTop: Spacing.md },
    controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, marginBottom: Spacing.sm },
    taskCount: { fontSize: 13, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant },
    controlBtns: { flexDirection: 'row', gap: 6 },
    controlBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: c.surfaceContainerLow },
    controlBtnActive: { backgroundColor: c.primaryFixed },
    controlBtnLabel: { fontSize: 12, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant },
    controlBtnLabelActive: { color: c.primary, fontFamily: Typography.fontBodySemiBold },
    sortChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.sm },
    chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: c.surfaceContainerLow, borderWidth: 1, borderColor: c.outlineVariant },
    chipActive: { backgroundColor: c.primaryFixed, borderColor: c.primary },
    chipLabel: { fontSize: 13, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant },
    chipLabelActive: { color: c.primary, fontFamily: Typography.fontBodySemiBold },
    tagStripWrapper: { height: 38, marginBottom: Spacing.sm },
    tagStripContent: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 4 },
    tagFilterChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: c.surfaceContainerLow, borderWidth: 1, borderColor: c.outlineVariant },
    tagFilterChipAll: { backgroundColor: c.primaryFixed, borderColor: c.primary },
    tagFilterDot: { width: 7, height: 7, borderRadius: 4 },
    tagFilterLabel: { fontSize: 12, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant },
    tagFilterLabelAll: { color: c.primary, fontFamily: Typography.fontBodySemiBold },
    searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surfaceContainerLow, borderRadius: Radius.lg, paddingHorizontal: Spacing.md, paddingVertical: 10, marginBottom: Spacing.sm },
    searchInput: { flex: 1, fontSize: 14, fontFamily: Typography.fontBody, color: c.onSurface, padding: 0 },
    group: { marginBottom: Spacing.lg },
    groupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.sm },
    groupDate: { fontSize: 11, fontFamily: Typography.fontBodySemiBold, color: c.outline, textTransform: 'uppercase', letterSpacing: 1.2 },
    groupCount: { backgroundColor: c.primaryFixed, paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.full },
    groupCountText: { fontSize: 9, fontFamily: Typography.fontBodySemiBold, color: c.primary, letterSpacing: 0.5 },
    bottomPad: { height: 120 },
  });
}
