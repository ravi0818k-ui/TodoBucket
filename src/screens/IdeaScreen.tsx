import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { randomUUID } from 'expo-crypto';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { Idea, Task } from '../types';
import { Colors, Radius, Spacing, Typography, Shadow } from '../constants/theme';

import TopAppBar from '../components/TopAppBar';
import IdeaCard from '../components/IdeaCard';
import FAB from '../components/FAB';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

export default function IdeaScreen() {
  const { state, addIdea, deleteIdea, addTask } = useApp();

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaDesc, setIdeaDesc] = useState('');

  const [confirmMakeTodo, setConfirmMakeTodo] = useState<Idea | null>(null);
  const [confirmDeleteIdea, setConfirmDeleteIdea] = useState<Idea | null>(null);

  function openAdd() {
    setIdeaTitle('');
    setIdeaDesc('');
    setAddModalVisible(true);
  }

  function handleSaveIdea() {
    if (!ideaTitle.trim()) return;
    const idea: Idea = {
      id: randomUUID(),
      title: ideaTitle.trim(),
      description: ideaDesc.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    addIdea(idea);
    setAddModalVisible(false);
  }

  function handleMakeTodo(idea: Idea) {
    const task: Task = {
      id: randomUUID(),
      title: idea.title,
      description: idea.description,
      status: 'unscheduled',
      createdAt: new Date().toISOString(),
    };
    addTask(task);
    deleteIdea(idea.id);
    setConfirmMakeTodo(null);
  }

  function handleDeleteIdea(idea: Idea) {
    deleteIdea(idea.id);
    setConfirmDeleteIdea(null);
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
          <Text style={styles.headerSub}>CAPTURE</Text>
          <Text style={styles.headerTitle}>Ideas</Text>
          <Text style={styles.headerDesc}>Capture ideas now, organize them later.</Text>
        </View>

        {state.ideas.length === 0 ? (
          <EmptyState
            icon="lightbulb-outline"
            title="No ideas yet"
            subtitle="Tap + to capture your first idea."
          />
        ) : (
          state.ideas.map(idea => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              onMakeTodo={() => setConfirmMakeTodo(idea)}
              onDelete={() => setConfirmDeleteIdea(idea)}
            />
          ))
        )}

        <View style={styles.bottomPad} />
      </ScrollView>

      <FAB onPress={openAdd} />

      {/* Add Idea Modal */}
      <Modal visible={addModalVisible} transparent animationType="slide" statusBarTranslucent>
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior="padding"
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setAddModalVisible(false)} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Capture an Idea</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setAddModalVisible(false)}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="close" size={22} color={Colors.outline} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Idea Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="What's the idea?"
              placeholderTextColor={Colors.outline}
              value={ideaTitle}
              onChangeText={setIdeaTitle}
            />

            <Text style={styles.inputLabel}>Description (optional)</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="Describe your idea..."
              placeholderTextColor={Colors.outline}
              value={ideaDesc}
              onChangeText={setIdeaDesc}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setAddModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, !ideaTitle.trim() && styles.saveBtnDisabled]}
                onPress={handleSaveIdea}
                activeOpacity={0.85}
                disabled={!ideaTitle.trim()}
              >
                <Text style={styles.saveBtnText}>Save Idea</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Confirm: Make todo */}
      <ConfirmDialog
        visible={!!confirmMakeTodo}
        title="Move to Todo?"
        message={`Move "${confirmMakeTodo?.title}" to the Unscheduled bucket?`}
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={() => confirmMakeTodo && handleMakeTodo(confirmMakeTodo)}
        onCancel={() => setConfirmMakeTodo(null)}
      />

      {/* Confirm: Delete idea */}
      <ConfirmDialog
        visible={!!confirmDeleteIdea}
        title="Delete Idea?"
        message="This will permanently delete this idea."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => confirmDeleteIdea && handleDeleteIdea(confirmDeleteIdea)}
        onCancel={() => setConfirmDeleteIdea(null)}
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
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurfaceVariant,
    marginTop: 4,
  },
  bottomPad: { height: 120 },

  // Modal
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(25,28,29,0.5)',
  },
  sheet: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.sm,
    ...Shadow.ambient,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.outlineVariant,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: Typography.fontHeadline,
    color: Colors.onSurface,
  },
  closeBtn: {
    padding: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.outline,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.xs,
    marginLeft: 2,
  },
  input: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: Typography.fontBody,
    color: Colors.onSurface,
    marginBottom: Spacing.md,
  },
  textarea: { height: 100, paddingTop: 12, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.onSurface,
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  saveBtnDisabled: { backgroundColor: Colors.outlineVariant },
  saveBtnText: {
    fontSize: 15,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.onPrimary,
  },
});
