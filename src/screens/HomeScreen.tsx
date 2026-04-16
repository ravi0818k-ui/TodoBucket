import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { randomUUID } from 'expo-crypto';

import { useApp } from '../context/AppContext';
import { Task, Priority } from '../types';
import { Colors, Spacing, Typography } from '../constants/theme';

import TopAppBar from '../components/TopAppBar';
import TaskCard from '../components/TaskCard';
import FAB from '../components/FAB';
import ConfirmDialog from '../components/ConfirmDialog';
import TaskFormModal, { TaskFormMode } from '../components/TaskFormModal';
import EmptyState from '../components/EmptyState';
import { BottomTabParamList } from '../navigation/BottomTabNavigator';

type NavProp = BottomTabNavigationProp<BottomTabParamList>;

export default function HomeScreen() {
  const { state, addTask, updateTask, deleteTask } = useApp();
  const navigation = useNavigation<NavProp>();

  const unscheduled = state.tasks.filter(t => t.status === 'unscheduled');

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<TaskFormMode>('add');
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Confirm dialogs
  const [confirmComplete, setConfirmComplete] = useState<Task | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Task | null>(null);

  // ── Modal handlers ────────────────────────────────────────────────────────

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

  function handleSave(data: Partial<Task>) {
    if (modalMode === 'add') {
      addTask({
        id: randomUUID(),
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
        status: 'unscheduled',
        createdAt: new Date().toISOString(),
      });
    } else if (modalMode === 'edit' && editingTask) {
      updateTask({
        ...editingTask,
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
      });
    } else if (modalMode === 'schedule' && editingTask) {
      updateTask({
        ...editingTask,
        title: data.title!,
        description: data.description,
        priority: data.priority as Priority | undefined,
        status: 'scheduled',
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
      });
      navigation.navigate('Scheduled');
    }
    setModalVisible(false);
  }

  function handleComplete(task: Task) {
    updateTask({ ...task, status: 'completed', completedAt: new Date().toISOString() });
    setConfirmComplete(null);
  }

  function handleDelete(task: Task) {
    deleteTask(task.id);
    setConfirmDelete(null);
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <View style={styles.screen}>
      <TopAppBar showMenu showSettings />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerDate}>{today.toUpperCase()}</Text>
          <Text style={styles.headerTitle}>Today's Focus</Text>
        </View>

        {unscheduled.length === 0 ? (
          <EmptyState
            icon="checkbox-blank-circle-outline"
            title="All clear!"
            subtitle="Tap the + button to add your first task."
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
        message="This will permanently delete the task and cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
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
  bottomPad: { height: 120 },
});
