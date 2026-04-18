import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Switch, Platform, Pressable, KeyboardAvoidingView,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Radius, Spacing, Typography, Shadow } from '../constants/theme';
import { AppColors } from '../constants/themes';
import { useTheme } from '../context/ThemeContext';
import PrioritySelector from './PrioritySelector';
import TagSelector from './TagSelector';
import { Task, Priority } from '../types';

export type TaskFormMode = 'add' | 'edit' | 'schedule';

interface Props {
  visible: boolean;
  mode: TaskFormMode;
  initialTask?: Partial<Task>;
  onClose: () => void;
  onSave: (data: Partial<Task>) => void;
}

function formatDateLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export default function TaskFormModal({ visible, mode, initialTask, onClose, onSave }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showDescription, setShowDescription] = useState(false);
  const [priority, setPriority] = useState<Priority | undefined>(undefined);
  const [scheduledDate, setScheduledDate] = useState<Date>(new Date());
  const [scheduledTime, setScheduledTime] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [timeEnabled, setTimeEnabled] = useState(false);
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    if (visible && initialTask) {
      setTitle(initialTask.title ?? '');
      setDescription(initialTask.description ?? '');
      setShowDescription(!!initialTask.description);
      setPriority(initialTask.priority);
      setTags(initialTask.tags ?? []);
      if (initialTask.scheduledDate) {
        const [y, m, d] = initialTask.scheduledDate.split('-').map(Number);
        setScheduledDate(new Date(y, m - 1, d));
      } else {
        setScheduledDate(new Date());
      }
      if (initialTask.scheduledTime) {
        const [h, min] = initialTask.scheduledTime.split(':').map(Number);
        const t = new Date();
        t.setHours(h, min, 0);
        setScheduledTime(t);
        setTimeEnabled(true);
      } else {
        setScheduledTime(new Date());
        setTimeEnabled(false);
      }
    }
    if (!visible) {
      setTitle(''); setDescription(''); setShowDescription(false); setPriority(undefined);
      setScheduledDate(new Date()); setScheduledTime(new Date());
      setShowDatePicker(false); setShowTimePicker(false); setTimeEnabled(false); setTags([]);
    }
  }, [visible, initialTask]);

  const titleLabel = mode === 'add' ? 'Add New Task' : mode === 'edit' ? 'Edit Task' : 'Schedule Task';
  const saveLabel = mode === 'add' ? 'Save Task' : mode === 'edit' ? 'Save Changes' : 'Schedule';

  function handleSave() {
    if (!title.trim()) return;
    const data: Partial<Task> = {
      title: title.trim(),
      description: showDescription ? description.trim() : undefined,
      priority,
      tags: tags.length > 0 ? tags : undefined,
    };
    if (mode === 'schedule') {
      const y = scheduledDate.getFullYear();
      const m = String(scheduledDate.getMonth() + 1).padStart(2, '0');
      const d = String(scheduledDate.getDate()).padStart(2, '0');
      data.scheduledDate = `${y}-${m}-${d}`;
      if (timeEnabled) {
        const h = String(scheduledTime.getHours()).padStart(2, '0');
        const min = String(scheduledTime.getMinutes()).padStart(2, '0');
        data.scheduledTime = `${h}:${min}`;
      } else {
        data.scheduledTime = undefined;
      }
    }
    onSave(data);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <KeyboardAvoidingView style={styles.overlay} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{titleLabel}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <MaterialCommunityIcons name="close" size={22} color={colors.outline} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Task Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="What needs to be done?"
              placeholderTextColor={colors.outline}
              value={title}
              onChangeText={setTitle}
              returnKeyType="next"
            />

            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <MaterialCommunityIcons name="text" size={20} color={colors.onSurfaceVariant} />
                <Text style={styles.toggleLabel}>Include Description</Text>
              </View>
              <Switch
                value={showDescription}
                onValueChange={setShowDescription}
                trackColor={{ false: colors.outlineVariant, true: colors.primaryContainer }}
                thumbColor={colors.white}
              />
            </View>

            {showDescription && (
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="Add more details about this task..."
                placeholderTextColor={colors.outline}
                value={description}
                onChangeText={setDescription}
                multiline numberOfLines={3} textAlignVertical="top"
              />
            )}

            <Text style={styles.label}>Priority (optional)</Text>
            <PrioritySelector value={priority} onChange={setPriority} />

            <Text style={styles.label}>Tags (optional)</Text>
            <TagSelector selected={tags} onChange={setTags} />

            {mode === 'schedule' && (
              <>
                <Text style={[styles.label, { marginTop: Spacing.md }]}>Schedule Date *</Text>
                <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowDatePicker(true)} activeOpacity={0.8}>
                  <MaterialCommunityIcons name="calendar" size={20} color={colors.primary} />
                  <Text style={styles.pickerBtnText}>{formatDateLabel(scheduledDate)}</Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={colors.outline} />
                </TouchableOpacity>

                <View style={styles.timeToggleRow}>
                  <View style={styles.timeToggleLeft}>
                    <MaterialCommunityIcons name="bell-outline" size={20} color={colors.onSurfaceVariant} />
                    <Text style={styles.timeToggleLabel}>Remind me at</Text>
                  </View>
                  <Switch
                    value={timeEnabled} onValueChange={setTimeEnabled}
                    trackColor={{ false: colors.outlineVariant, true: colors.primaryContainer }}
                    thumbColor={colors.white}
                  />
                </View>
                {timeEnabled && (
                  <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowTimePicker(true)} activeOpacity={0.8}>
                    <MaterialCommunityIcons name="clock-outline" size={20} color={colors.primary} />
                    <Text style={styles.pickerBtnText}>
                      {scheduledTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                    </Text>
                    <MaterialCommunityIcons name="chevron-right" size={20} color={colors.outline} />
                  </TouchableOpacity>
                )}

                {showDatePicker && (
                  <DateTimePicker value={scheduledDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} minimumDate={new Date()}
                    onChange={(_, date) => { setShowDatePicker(false); if (date) setScheduledDate(date); }}
                  />
                )}
                {showTimePicker && (
                  <DateTimePicker value={scheduledTime} mode="time" display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, time) => { setShowTimePicker(false); if (time) setScheduledTime(time); }}
                  />
                )}
              </>
            )}

            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, !title.trim() && styles.saveBtnDisabled]}
                onPress={handleSave} activeOpacity={0.85} disabled={!title.trim()}
              >
                <Text style={styles.saveBtnText}>{saveLabel}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(25,28,29,0.5)' },
    sheet: { backgroundColor: c.surfaceContainerLowest, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl, paddingTop: Spacing.sm, maxHeight: '92%', ...Shadow.ambient },
    handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: c.outlineVariant, alignSelf: 'center', marginBottom: Spacing.md },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.lg },
    title: { fontSize: 22, fontFamily: Typography.fontHeadline, color: c.onSurface },
    closeBtn: { padding: 8, borderRadius: Radius.full, backgroundColor: c.surfaceContainerLow },
    label: { fontSize: 10, fontFamily: Typography.fontBodySemiBold, color: c.outline, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.xs, marginLeft: 2 },
    input: { backgroundColor: c.surfaceContainerLow, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 14, fontSize: 15, fontFamily: Typography.fontBody, color: c.onSurface, marginBottom: Spacing.md },
    textarea: { height: 88, paddingTop: 12 },
    toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md, paddingVertical: 4 },
    toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    toggleLabel: { fontSize: 14, fontFamily: Typography.fontBodyMedium, color: c.onSurface },
    timeToggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.sm, marginBottom: Spacing.sm, paddingVertical: 4 },
    timeToggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    timeToggleLabel: { fontSize: 14, fontFamily: Typography.fontBodyMedium, color: c.onSurface },
    pickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.surfaceContainerLow, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 14, gap: Spacing.sm, marginBottom: Spacing.sm },
    pickerBtnText: { flex: 1, fontSize: 15, fontFamily: Typography.fontBodyMedium, color: c.onSurface },
    actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
    cancelBtn: { flex: 1, paddingVertical: 16, borderRadius: Radius.lg, backgroundColor: c.surfaceContainerHigh, alignItems: 'center' },
    cancelBtnText: { fontSize: 15, fontFamily: Typography.fontBodySemiBold, color: c.onSurface },
    saveBtn: { flex: 2, paddingVertical: 16, borderRadius: Radius.lg, backgroundColor: c.primary, alignItems: 'center', shadowColor: c.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 6 },
    saveBtnDisabled: { backgroundColor: c.outlineVariant, shadowOpacity: 0, elevation: 0 },
    saveBtnText: { fontSize: 15, fontFamily: Typography.fontBodySemiBold, color: c.onPrimary },
  });
}
