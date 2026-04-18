import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert, Platform,
  TextInput, Modal,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { randomUUID } from 'expo-crypto';

import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { CustomTag } from '../types';
import { requestNotificationPermission } from '../services/notifications';
import { exportToFile, importFromFile } from '../services/dataPortability';
import { Radius, Spacing, Typography, Shadow } from '../constants/theme';
import { AppColors, THEME_META, ThemeName } from '../constants/themes';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAG_PALETTE = [
  '#3b82f6', '#ef4444', '#8b5cf6', '#f59e0b', '#22c55e',
  '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#6366f1',
  '#f43f5e', '#84cc16',
];

type NavProp = StackNavigationProp<RootStackParamList>;

const THEME_ORDER: ThemeName[] = ['pebble', 'night', 'blossom', 'sage', 'graphite'];
const DARK_THEMES: ThemeName[] = ['night', 'graphite'];
const LIGHT_THEMES: ThemeName[] = ['pebble', 'blossom', 'sage'];

function parseTime(timeStr: string): Date {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

function formatTime(timeStr: string): string {
  return parseTime(timeStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

interface SettingRowProps {
  icon: string; iconBg: string; iconColor: string;
  title: string; subtitle?: string;
  onPress?: () => void; rightElement?: React.ReactNode;
}

function SettingRow({ icon, iconBg, iconColor, title, subtitle, onPress, rightElement }: SettingRowProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper style={styles.settingRow} onPress={onPress} activeOpacity={onPress ? 0.75 : 1}>
      <View style={[styles.settingIcon, { backgroundColor: iconBg }]}>
        <MaterialCommunityIcons name={icon as any} size={22} color={iconColor} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {rightElement ?? (onPress && <MaterialCommunityIcons name="chevron-right" size={20} color={colors.outline} />)}
    </Wrapper>
  );
}

export default function SettingsScreen() {
  const { state, updateSettings, resetAll, addTag, updateTag, deleteTag, reorderTags } = useApp();
  const { showToast } = useToast();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();

  const { notificationEnabled, notificationTime = '09:00' } = state.settings;
  const [showTimePicker, setShowTimePicker] = useState(false);

  const currentTheme = (state.settings.theme ?? 'pebble') as ThemeName;

  // Tag management state
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [editingTag, setEditingTag] = useState<CustomTag | null>(null);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState(TAG_PALETTE[0]);

  function openAddTag() {
    setEditingTag(null);
    setTagName('');
    setTagColor(TAG_PALETTE[0]);
    setTagModalVisible(true);
  }

  function openEditTag(tag: CustomTag) {
    setEditingTag(tag);
    setTagName(tag.name);
    setTagColor(tag.color);
    setTagModalVisible(true);
  }

  function handleSaveTag() {
    const name = tagName.trim();
    if (!name) return;
    if (editingTag) {
      updateTag({ ...editingTag, name, color: tagColor });
    } else {
      addTag({ id: randomUUID(), name, color: tagColor });
    }
    setTagModalVisible(false);
  }

  function handleDeleteTag(tag: CustomTag) {
    Alert.alert('Delete Tag', `Delete tag "${tag.name}"? Tasks using this tag won't be affected.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTag(tag.id) },
    ]);
  }

  function moveTag(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= state.customTags.length) return;
    const arr = [...state.customTags];
    [arr[index], arr[next]] = [arr[next], arr[index]];
    reorderTags(arr);
  }

  function handleDarkModeToggle(val: boolean) {
    if (val) {
      updateSettings({ theme: 'night' });
    } else {
      const lightTheme: ThemeName = ['blossom', 'sage'].includes(currentTheme) ? currentTheme : 'pebble';
      updateSettings({ theme: lightTheme });
    }
  }

  async function handleNotificationToggle(val: boolean) {
    if (val) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert('Permission Required', 'Please enable notifications for Todo Bucket in your device settings.', [{ text: 'OK' }]);
        return;
      }
    }
    updateSettings({ notificationEnabled: val });
  }

  function handleTimeChange(_: unknown, date?: Date) {
    setShowTimePicker(false);
    if (!date) return;
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    updateSettings({ notificationTime: `${h}:${m}` });
  }

  async function handleTestNotification() {
    const granted = await requestNotificationPermission();
    if (!granted) {
      showToast({ message: 'Notifications are disabled on this device', type: 'danger' });
      return;
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Todo Bucket 🔔',
        body: "Heads up! Your task reminders will arrive just like this. Stay on top of your day!",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 1,
      },
    });
    showToast({ message: 'Test notification sent!', type: 'success' });
  }

  async function handleExport() {
    const result = await exportToFile();
    if (!result.success) Alert.alert('Export Failed', result.error ?? 'Unknown error');
  }

  async function handleImport() {
    const result = await importFromFile();
    if (!result.success && result.error !== 'No file selected.') {
      Alert.alert('Import Failed', result.error ?? 'Unknown error');
    } else if (result.success) {
      Alert.alert('Import Successful', 'Your data has been restored. Please restart the app.');
    }
  }

  function handleEraseAll() {
    Alert.alert('Erase All Data', 'This will permanently erase all tasks, ideas, and settings. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Erase Everything', style: 'destructive', onPress: async () => { await resetAll(); navigation.goBack(); } },
    ]);
  }

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Storage Philosophy */}
        <View style={styles.section}>
          <View style={styles.infoCard}>
            <Text style={styles.sectionLabel}>Storage Philosophy</Text>
            <Text style={styles.infoText}>
              Todo Bucket is built on a{' '}
              <Text style={styles.bold}>privacy-first</Text> local-only storage system. All your tasks, buckets, and schedules are stored directly on your device. No cloud, no tracking — just your data.
            </Text>
          </View>
        </View>

        {/* Appearance */}
        <Text style={styles.sectionHeader}>Appearance</Text>
        <View style={styles.card}>
          {/* Dark mode toggle */}
          <SettingRow
            icon={isDark ? 'weather-night' : 'white-balance-sunny'}
            iconBg={isDark ? colors.surfaceContainerHigh : colors.primaryFixed}
            iconColor={isDark ? colors.primary : colors.primary}
            title="Dark Mode"
            subtitle={isDark ? 'On' : 'Off'}
            rightElement={
              <Switch
                value={isDark}
                onValueChange={handleDarkModeToggle}
                trackColor={{ false: colors.outlineVariant, true: colors.primaryContainer }}
                thumbColor={colors.white}
              />
            }
          />
          <View style={styles.divider} />
          {/* Theme picker */}
          <View style={styles.themeHeaderRow}>
            <MaterialCommunityIcons name="palette-outline" size={18} color={colors.onSurfaceVariant} />
            <Text style={styles.themeHeaderLabel}>Theme</Text>
            <Text style={styles.themeHeaderCurrent}>{THEME_META[currentTheme].label}</Text>
          </View>
          <View style={styles.themeRow}>
            {(isDark ? DARK_THEMES : LIGHT_THEMES).map(name => {
              const meta = THEME_META[name];
              const isSelected = currentTheme === name;
              return (
                <TouchableOpacity key={name} style={styles.themeSwatch} onPress={() => updateSettings({ theme: name })} activeOpacity={0.8}>
                  <View style={[styles.themeCircle, { backgroundColor: meta.preview }, isSelected && styles.themeCircleSelected]}>
                    {isSelected && <MaterialCommunityIcons name="check" size={16} color="#fff" />}
                  </View>
                  <Text style={[styles.themeLabel, isSelected && styles.themeLabelSelected]}>{meta.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Notifications */}
        <Text style={styles.sectionHeader}>Notifications</Text>
        <View style={styles.card}>
          <SettingRow
            icon="bell-ring-outline" iconBg={colors.primaryFixed} iconColor={colors.primary}
            title="Daily Reminder" subtitle="Get a nudge to review your tasks"
            rightElement={<Switch value={notificationEnabled} onValueChange={handleNotificationToggle} trackColor={{ false: colors.outlineVariant, true: colors.primaryContainer }} thumbColor={colors.white} />}
          />
          {notificationEnabled && (
            <SettingRow
              icon="clock-outline" iconBg={colors.surfaceContainerHigh} iconColor={colors.onSurfaceVariant}
              title="Notification Time" subtitle={formatTime(notificationTime)}
              onPress={() => setShowTimePicker(true)}
              rightElement={<Text style={styles.timeValue}>{formatTime(notificationTime)}</Text>}
            />
          )}
          <View style={styles.divider} />
          <SettingRow
            icon="bell-badge-outline" iconBg={colors.primaryFixed} iconColor={colors.primary}
            title="Test Notification" subtitle="Send a sample to see how it looks"
            onPress={handleTestNotification}
          />
        </View>

        {showTimePicker && (
          <DateTimePicker value={parseTime(notificationTime)} mode="time" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={handleTimeChange} />
        )}

        {/* Data Portability */}
        <Text style={styles.sectionHeader}>Data Portability</Text>
        <View style={styles.card}>
          <SettingRow icon="download-outline" iconBg={colors.secondaryFixed} iconColor={colors.secondary} title="Export data as JSON" subtitle="Save a backup to your device" onPress={handleExport} />
          <View style={styles.divider} />
          <SettingRow icon="upload-outline" iconBg={colors.secondaryFixed} iconColor={colors.secondary} title="Import data from JSON" subtitle="Restore a previous backup" onPress={handleImport} />
        </View>

        {/* Tags */}
        <Text style={styles.sectionHeader}>Tags</Text>
        <View style={styles.card}>
          {state.customTags.map((tag, i) => (
            <View key={tag.id}>
              {i > 0 && <View style={styles.divider} />}
              <View style={styles.tagRow}>
                <View style={[styles.tagDot, { backgroundColor: tag.color }]} />
                <Text style={styles.tagName}>{tag.name}</Text>
                <View style={styles.tagActions}>
                  <TouchableOpacity style={styles.tagActionBtn} onPress={() => moveTag(i, -1)} activeOpacity={0.7} disabled={i === 0}>
                    <MaterialCommunityIcons name="chevron-up" size={18} color={i === 0 ? colors.outlineVariant : colors.onSurfaceVariant} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.tagActionBtn} onPress={() => moveTag(i, 1)} activeOpacity={0.7} disabled={i === state.customTags.length - 1}>
                    <MaterialCommunityIcons name="chevron-down" size={18} color={i === state.customTags.length - 1 ? colors.outlineVariant : colors.onSurfaceVariant} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.tagActionBtn} onPress={() => openEditTag(tag)} activeOpacity={0.7}>
                    <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.onSurfaceVariant} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.tagActionBtn} onPress={() => handleDeleteTag(tag)} activeOpacity={0.7}>
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.tertiary} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
          {state.customTags.length > 0 && <View style={styles.divider} />}
          <TouchableOpacity style={styles.addTagBtn} onPress={openAddTag} activeOpacity={0.7}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.primary} />
            <Text style={styles.addTagLabel}>Add Tag</Text>
          </TouchableOpacity>
        </View>

        {/* Danger Zone */}
        <Text style={[styles.sectionHeader, { color: colors.tertiary }]}>Danger Zone</Text>
        <TouchableOpacity style={styles.dangerCard} onPress={handleEraseAll} activeOpacity={0.8}>
          <View style={styles.dangerIcon}>
            <MaterialCommunityIcons name="delete-forever-outline" size={24} color={colors.onTertiary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.dangerTitle}>Erase all app data</Text>
            <Text style={styles.dangerSubtitle}>This action cannot be undone.</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.onTertiary} />
        </TouchableOpacity>

        {/* Version */}
        <View style={styles.versionWrap}>
          <View style={styles.versionBadge}>
            <View style={styles.versionDot} />
            <Text style={styles.versionText}>Version {appVersion}</Text>
          </View>
          <Text style={styles.versionTagline}>Made with love for your productivity.</Text>
        </View>

        <View style={{ height: insets.bottom + Spacing.lg }} />
      </ScrollView>

      {/* Tag add/edit modal */}
      <Modal visible={tagModalVisible} transparent animationType="fade" onRequestClose={() => setTagModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>{editingTag ? 'Edit Tag' : 'New Tag'}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Tag name"
              placeholderTextColor={colors.outline}
              value={tagName}
              onChangeText={setTagName}
              maxLength={24}
              autoFocus
            />
            <Text style={styles.colorPickerLabel}>Color</Text>
            <View style={styles.colorPalette}>
              {TAG_PALETTE.map(c => (
                <TouchableOpacity key={c} style={[styles.colorSwatch, { backgroundColor: c }, tagColor === c && styles.colorSwatchSelected]} onPress={() => setTagColor(c)} activeOpacity={0.8}>
                  {tagColor === c && <MaterialCommunityIcons name="check" size={14} color="#fff" />}
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setTagModalVisible(false)} activeOpacity={0.7}>
                <Text style={styles.modalCancelLabel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSaveBtn, { backgroundColor: tagColor }]} onPress={handleSaveTag} activeOpacity={0.8}>
                <Text style={styles.modalSaveLabel}>{editingTag ? 'Save' : 'Add'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: c.surface },
    backBtn: { width: 40, height: 40, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
    topBarTitle: { fontSize: 18, fontFamily: Typography.fontHeadline, color: c.primary, letterSpacing: -0.5 },
    scroll: { flex: 1 },
    content: { paddingHorizontal: Spacing.md, paddingTop: Spacing.sm },
    sectionHeader: { fontSize: 11, fontFamily: Typography.fontBodySemiBold, color: c.outline, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: Spacing.sm, marginTop: Spacing.md, paddingHorizontal: 4 },
    section: { marginBottom: Spacing.sm },
    sectionLabel: { fontSize: 11, fontFamily: Typography.fontBodySemiBold, color: c.outline, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: Spacing.sm },
    infoCard: { backgroundColor: c.surfaceContainerLow, borderRadius: Radius.xl, padding: Spacing.md },
    infoText: { fontSize: 14, fontFamily: Typography.fontBody, color: c.onSurfaceVariant, lineHeight: 22 },
    bold: { fontFamily: Typography.fontBodySemiBold, color: c.onSurface },
    card: { backgroundColor: c.surfaceContainerLowest, borderRadius: Radius.xl, overflow: 'hidden', ...Shadow.card, marginBottom: Spacing.sm },
    settingRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: Spacing.sm },
    settingIcon: { width: 42, height: 42, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    settingText: { flex: 1 },
    settingTitle: { fontSize: 15, fontFamily: Typography.fontBodyMedium, color: c.onSurface },
    settingSubtitle: { fontSize: 12, fontFamily: Typography.fontBody, color: c.onSurfaceVariant, marginTop: 1 },
    timeValue: { fontSize: 16, fontFamily: Typography.fontBodySemiBold, color: c.primary },
    divider: { height: 1, backgroundColor: c.surfaceContainerLow, marginHorizontal: Spacing.md },
    // Theme picker
    themeHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: 4 },
    themeHeaderLabel: { fontSize: 14, fontFamily: Typography.fontBodyMedium, color: c.onSurface, flex: 1 },
    themeHeaderCurrent: { fontSize: 12, fontFamily: Typography.fontBodySemiBold, color: c.primary },
    themeRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: Spacing.md, paddingBottom: Spacing.md, paddingTop: 4, gap: 4 },
    themeSwatch: { alignItems: 'center', gap: 6, flex: 1 },
    themeCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    themeCircleSelected: { borderWidth: 2.5, borderColor: c.onSurface },
    themeLabel: { fontSize: 10, fontFamily: Typography.fontBody, color: c.onSurfaceVariant, textAlign: 'center' },
    themeLabelSelected: { fontFamily: Typography.fontBodySemiBold, color: c.onSurface },
    // Danger
    dangerCard: { backgroundColor: `${c.tertiaryFixed}60`, borderRadius: Radius.xl, padding: Spacing.md, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderWidth: 1, borderColor: `${c.tertiaryContainer}40`, marginBottom: Spacing.sm },
    dangerIcon: { width: 42, height: 42, borderRadius: Radius.md, backgroundColor: c.tertiaryContainer, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    dangerTitle: { fontSize: 15, fontFamily: Typography.fontBodySemiBold, color: c.onSurface },
    dangerSubtitle: { fontSize: 12, fontFamily: Typography.fontBody, color: c.onSurfaceVariant, marginTop: 1 },
    // Tags
    tagRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: 12, gap: Spacing.sm },
    tagDot: { width: 12, height: 12, borderRadius: 6, flexShrink: 0 },
    tagName: { flex: 1, fontSize: 15, fontFamily: Typography.fontBodyMedium, color: c.onSurface },
    tagActions: { flexDirection: 'row', gap: 2 },
    tagActionBtn: { padding: 6, borderRadius: Radius.sm },
    addTagBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: Spacing.md, paddingVertical: 14 },
    addTagLabel: { fontSize: 14, fontFamily: Typography.fontBodySemiBold, color: c.primary },
    // Tag modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
    modalSheet: { backgroundColor: c.surfaceContainerLowest, borderRadius: Radius.xl, padding: Spacing.lg, width: '100%', ...Shadow.card },
    modalTitle: { fontSize: 17, fontFamily: Typography.fontHeadline, color: c.onSurface, marginBottom: Spacing.md },
    modalInput: { backgroundColor: c.surfaceContainerLow, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 12, fontSize: 15, fontFamily: Typography.fontBody, color: c.onSurface, borderWidth: 1, borderColor: c.outlineVariant, marginBottom: Spacing.md },
    colorPickerLabel: { fontSize: 11, fontFamily: Typography.fontBodySemiBold, color: c.outline, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: Spacing.sm },
    colorPalette: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.lg },
    colorSwatch: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    colorSwatchSelected: { borderWidth: 3, borderColor: c.onSurface },
    modalBtns: { flexDirection: 'row', gap: Spacing.sm },
    modalCancelBtn: { flex: 1, paddingVertical: 13, borderRadius: Radius.md, backgroundColor: c.surfaceContainerLow, alignItems: 'center' },
    modalCancelLabel: { fontSize: 15, fontFamily: Typography.fontBodyMedium, color: c.onSurfaceVariant },
    modalSaveBtn: { flex: 1, paddingVertical: 13, borderRadius: Radius.md, alignItems: 'center' },
    modalSaveLabel: { fontSize: 15, fontFamily: Typography.fontBodySemiBold, color: '#fff' },
    // Version
    versionWrap: { alignItems: 'center', paddingVertical: Spacing.xl, gap: Spacing.xs },
    versionBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surfaceContainerHigh, paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: Radius.full },
    versionDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.primary },
    versionText: { fontSize: 11, fontFamily: Typography.fontBodySemiBold, color: c.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1 },
    versionTagline: { fontSize: 12, fontFamily: Typography.fontBody, color: c.outline },
  });
}
