import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Switch, Platform, Pressable, KeyboardAvoidingView,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography, Shadow } from '../constants/theme';
import { RecurringTask, RecurringFrequency } from '../types';

interface Props {
  visible: boolean;
  initialTask?: RecurringTask;
  onClose: () => void;
  onSave: (data: Omit<RecurringTask, 'id' | 'createdAt' | 'notificationIds'>) => void;
}

const FREQUENCIES: { key: RecurringFrequency; label: string; icon: string }[] = [
  { key: 'daily',     label: 'Daily',     icon: 'weather-sunny' },
  { key: 'weekly',    label: 'Weekly',    icon: 'calendar-week' },
  { key: 'monthly',   label: 'Monthly',   icon: 'calendar-month' },
  { key: 'quarterly', label: 'Quarterly', icon: 'calendar-refresh' },
  { key: 'yearly',    label: 'Yearly',    icon: 'calendar-star' },
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function maxDaysForMonth(m: number): number {
  if (m === 2) return 29;
  if ([4, 6, 9, 11].includes(m)) return 30;
  return 31;
}

function formatTimeLabel(d: Date): string {
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function RecurringFormModal({ visible, initialTask, onClose, onSave }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showDesc, setShowDesc] = useState(false);
  const [frequency, setFrequency] = useState<RecurringFrequency>('daily');
  const [time, setTime] = useState<Date>(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState(1); // Monday default
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [month, setMonth] = useState(1);

  useEffect(() => {
    if (visible && initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description ?? '');
      setShowDesc(!!initialTask.description);
      setFrequency(initialTask.frequency);
      setDayOfWeek(initialTask.dayOfWeek ?? 1);
      setDayOfMonth(initialTask.dayOfMonth ?? 1);
      setMonth(initialTask.month ?? 1);
      const [h, m] = initialTask.time.split(':').map(Number);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      setTime(d);
    }
    if (!visible) {
      setTitle('');
      setDescription('');
      setShowDesc(false);
      setFrequency('daily');
      setTime(new Date());
      setShowTimePicker(false);
      setDayOfWeek(1);
      setDayOfMonth(1);
      setMonth(1);
    }
  }, [visible, initialTask]);

  function handleSave() {
    if (!title.trim()) return;
    const h = String(time.getHours()).padStart(2, '0');
    const m = String(time.getMinutes()).padStart(2, '0');
    onSave({
      title: title.trim(),
      description: showDesc && description.trim() ? description.trim() : undefined,
      frequency,
      time: `${h}:${m}`,
      dayOfWeek: frequency === 'weekly' ? dayOfWeek : undefined,
      dayOfMonth: ['monthly', 'quarterly', 'yearly'].includes(frequency) ? dayOfMonth : undefined,
      month: frequency === 'yearly' ? month : undefined,
    });
  }

  const isEdit = !!initialTask;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{isEdit ? 'Edit Recurring' : 'New Recurring Task'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <MaterialCommunityIcons name="close" size={22} color={Colors.outline} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Title */}
            <Text style={styles.label}>Task Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="What repeats?"
              placeholderTextColor={Colors.outline}
              value={title}
              onChangeText={setTitle}
            />

            {/* Description toggle */}
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <MaterialCommunityIcons name="text" size={20} color={Colors.onSurfaceVariant} />
                <Text style={styles.toggleLabel}>Add Description</Text>
              </View>
              <Switch
                value={showDesc}
                onValueChange={setShowDesc}
                trackColor={{ false: Colors.outlineVariant, true: Colors.primaryContainer }}
                thumbColor={Colors.white}
              />
            </View>
            {showDesc && (
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="Optional details…"
                placeholderTextColor={Colors.outline}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            )}

            {/* Frequency */}
            <Text style={styles.label}>Frequency *</Text>
            <View style={styles.freqRow}>
              {FREQUENCIES.map(f => (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.freqChip, frequency === f.key && styles.freqChipActive]}
                  onPress={() => setFrequency(f.key)}
                  activeOpacity={0.75}
                >
                  <MaterialCommunityIcons
                    name={f.icon as any}
                    size={16}
                    color={frequency === f.key ? Colors.primary : Colors.onSurfaceVariant}
                  />
                  <Text style={[styles.freqLabel, frequency === f.key && styles.freqLabelActive]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Weekly: day of week */}
            {frequency === 'weekly' && (
              <>
                <Text style={styles.label}>Day of Week</Text>
                <View style={styles.dayRow}>
                  {DAY_NAMES.map((d, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.dayChip, dayOfWeek === i && styles.dayChipActive]}
                      onPress={() => setDayOfWeek(i)}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.dayLabel, dayOfWeek === i && styles.dayLabelActive]}>{d}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Yearly: pick month first, then day adjusts */}
            {frequency === 'yearly' && (
              <>
                <Text style={styles.label}>Month</Text>
                <View style={styles.monthRow}>
                  {MONTH_NAMES.map((m, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.monthChip, month === i + 1 && styles.monthChipActive]}
                      onPress={() => {
                        const newMonth = i + 1;
                        setMonth(newMonth);
                        // Clamp day if new month has fewer days
                        const max = maxDaysForMonth(newMonth);
                        if (dayOfMonth > max) setDayOfMonth(max);
                      }}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.monthLabel, month === i + 1 && styles.monthLabelActive]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Monthly / Quarterly / Yearly: day of month */}
            {['monthly', 'quarterly', 'yearly'].includes(frequency) && (() => {
              const maxDays = frequency === 'yearly' ? maxDaysForMonth(month) : 31;
              const isFeb29 = frequency === 'yearly' && month === 2 && dayOfMonth === 29;
              const showSkipHint = frequency !== 'yearly' && dayOfMonth > 28;
              return (
                <>
                  <Text style={styles.label}>Day of Month</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayNumScroll}>
                    <View style={styles.dayNumRow}>
                      {Array.from({ length: maxDays }, (_, i) => i + 1).map(d => (
                        <TouchableOpacity
                          key={d}
                          style={[styles.numChip, dayOfMonth === d && styles.numChipActive]}
                          onPress={() => setDayOfMonth(d)}
                          activeOpacity={0.75}
                        >
                          <Text style={[styles.numLabel, dayOfMonth === d && styles.numLabelActive]}>{d}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                  {isFeb29 && (
                    <View style={styles.warnBox}>
                      <MaterialCommunityIcons name="alert-outline" size={14} color="#b45309" />
                      <Text style={styles.warnText}>
                        Feb 29 only exists in leap years. The reminder will not fire in non-leap years.
                      </Text>
                    </View>
                  )}
                  {showSkipHint && (
                    <Text style={styles.hint}>
                      Months with fewer than {dayOfMonth} days will skip this date.
                    </Text>
                  )}
                  {frequency === 'quarterly' && (
                    <Text style={styles.hint}>Fires on Jan, Apr, Jul, Oct on the selected day.</Text>
                  )}
                </>
              );
            })()}

            {/* Time */}
            <Text style={[styles.label, { marginTop: Spacing.sm }]}>Remind me at</Text>
            <TouchableOpacity
              style={styles.pickerBtn}
              onPress={() => setShowTimePicker(true)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="clock-outline" size={20} color={Colors.primary} />
              <Text style={styles.pickerBtnText}>{formatTimeLabel(time)}</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.outline} />
            </TouchableOpacity>

            {showTimePicker && (
              <DateTimePicker
                value={time}
                mode="time"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(_, t) => {
                  setShowTimePicker(false);
                  if (t) setTime(t);
                }}
              />
            )}

            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, !title.trim() && styles.saveBtnDisabled]}
                onPress={handleSave}
                activeOpacity={0.85}
                disabled={!title.trim()}
              >
                <Text style={styles.saveBtnText}>{isEdit ? 'Save Changes' : 'Create'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    maxHeight: '92%',
    ...Shadow.ambient,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.outlineVariant,
    alignSelf: 'center', marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.lg,
  },
  title: { fontSize: 22, fontFamily: Typography.fontHeadline, color: Colors.onSurface },
  closeBtn: { padding: 8, borderRadius: Radius.full, backgroundColor: Colors.surfaceContainerLow },
  label: {
    fontSize: 10, fontFamily: Typography.fontBodySemiBold, color: Colors.outline,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.xs, marginLeft: 2,
  },
  input: {
    backgroundColor: Colors.surfaceContainerLow, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 14,
    fontSize: 15, fontFamily: Typography.fontBody, color: Colors.onSurface,
    marginBottom: Spacing.md,
  },
  textarea: { height: 88, paddingTop: 12 },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: Spacing.md, paddingVertical: 4,
  },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleLabel: { fontSize: 14, fontFamily: Typography.fontBodyMedium, color: Colors.onSurface },
  freqRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.md },
  freqChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1, borderColor: Colors.outlineVariant,
  },
  freqChipActive: { backgroundColor: Colors.primaryFixed, borderColor: Colors.primary },
  freqLabel: { fontSize: 13, fontFamily: Typography.fontBodyMedium, color: Colors.onSurfaceVariant },
  freqLabelActive: { color: Colors.primary, fontFamily: Typography.fontBodySemiBold },
  dayRow: { flexDirection: 'row', gap: 6, marginBottom: Spacing.md, flexWrap: 'wrap' },
  dayChip: {
    width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLow, borderWidth: 1, borderColor: Colors.outlineVariant,
  },
  dayChipActive: { backgroundColor: Colors.primaryFixed, borderColor: Colors.primary },
  dayLabel: { fontSize: 11, fontFamily: Typography.fontBodyMedium, color: Colors.onSurfaceVariant },
  dayLabelActive: { color: Colors.primary, fontFamily: Typography.fontBodySemiBold },
  dayNumScroll: { marginBottom: 4 },
  dayNumRow: { flexDirection: 'row', gap: 6, paddingBottom: Spacing.sm },
  numChip: {
    width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLow, borderWidth: 1, borderColor: Colors.outlineVariant,
  },
  numChipActive: { backgroundColor: Colors.primaryFixed, borderColor: Colors.primary },
  numLabel: { fontSize: 12, fontFamily: Typography.fontBodyMedium, color: Colors.onSurfaceVariant },
  numLabelActive: { color: Colors.primary, fontFamily: Typography.fontBodySemiBold },
  monthRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.md },
  monthChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow, borderWidth: 1, borderColor: Colors.outlineVariant,
  },
  monthChipActive: { backgroundColor: Colors.primaryFixed, borderColor: Colors.primary },
  monthLabel: { fontSize: 13, fontFamily: Typography.fontBodyMedium, color: Colors.onSurfaceVariant },
  monthLabelActive: { color: Colors.primary, fontFamily: Typography.fontBodySemiBold },
  hint: {
    fontSize: 11, fontFamily: Typography.fontBody, color: Colors.outline,
    marginBottom: Spacing.md, marginLeft: 2,
  },
  warnBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    backgroundColor: '#fffbeb', borderRadius: Radius.md,
    padding: Spacing.sm, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: '#fde68a',
  },
  warnText: {
    flex: 1, fontSize: 11, fontFamily: Typography.fontBody,
    color: '#92400e', lineHeight: 16,
  },
  pickerBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 14,
    gap: Spacing.sm, marginBottom: Spacing.sm,
  },
  pickerBtnText: {
    flex: 1, fontSize: 15, fontFamily: Typography.fontBodyMedium, color: Colors.onSurface,
  },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  cancelBtn: {
    flex: 1, paddingVertical: 16, borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceContainerHigh, alignItems: 'center',
  },
  cancelBtnText: { fontSize: 15, fontFamily: Typography.fontBodySemiBold, color: Colors.onSurface },
  saveBtn: {
    flex: 2, paddingVertical: 16, borderRadius: Radius.lg,
    backgroundColor: Colors.primary, alignItems: 'center',
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25, shadowRadius: 12, elevation: 6,
  },
  saveBtnDisabled: { backgroundColor: Colors.outlineVariant, shadowOpacity: 0, elevation: 0 },
  saveBtnText: { fontSize: 15, fontFamily: Typography.fontBodySemiBold, color: Colors.onPrimary },
});
