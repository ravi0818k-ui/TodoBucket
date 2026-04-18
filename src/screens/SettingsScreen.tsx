import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';

import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { requestNotificationPermission } from '../services/notifications';
import * as Notifications from 'expo-notifications';
import { exportToFile, importFromFile } from '../services/dataPortability';
import { Colors, Radius, Spacing, Typography, Shadow } from '../constants/theme';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type NavProp = StackNavigationProp<RootStackParamList>;

function parseTime(timeStr: string): Date {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

function formatTime(timeStr: string): string {
  const d = parseTime(timeStr);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

interface SettingRowProps {
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
}

function SettingRow({ icon, iconBg, iconColor, title, subtitle, onPress, rightElement }: SettingRowProps) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      style={styles.settingRow}
      onPress={onPress}
      activeOpacity={onPress ? 0.75 : 1}
    >
      <View style={[styles.settingIcon, { backgroundColor: iconBg }]}>
        <MaterialCommunityIcons name={icon as any} size={22} color={iconColor} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {rightElement ??
        (onPress && (
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.outline} />
        ))}
    </Wrapper>
  );
}

export default function SettingsScreen() {
  const { state, updateSettings, resetAll } = useApp();
  const { showToast } = useToast();
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();

  const { notificationEnabled, notificationTime = '09:00' } = state.settings;
  const [showTimePicker, setShowTimePicker] = useState(false);

  async function handleNotificationToggle(val: boolean) {
    if (val) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Permission Required',
          'Please enable notifications for Todo Bucket in your device settings.',
          [{ text: 'OK' }]
        );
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
      trigger: { seconds: 1 },
    });
    showToast({ message: 'Test notification sent!', type: 'success' });
  }

  async function handleExport() {
    const result = await exportToFile();
    if (!result.success) {
      Alert.alert('Export Failed', result.error ?? 'Unknown error');
    }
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
    Alert.alert(
      'Erase All Data',
      'This will permanently erase all tasks, ideas, and settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Erase Everything',
          style: 'destructive',
          onPress: async () => {
            await resetAll();
            navigation.goBack();
          },
        },
      ]
    );
  }

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={Colors.onSurface} />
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
              <Text style={styles.bold}>privacy-first</Text> local-only storage system. All your
              tasks, buckets, and schedules are stored directly on your device in a JSON-based format.
              No cloud, no tracking — just your data, controlled by you.
            </Text>
          </View>
        </View>

        {/* Notifications */}
        <Text style={styles.sectionHeader}>Notifications</Text>
        <View style={styles.card}>
          <SettingRow
            icon="bell-ring-outline"
            iconBg={Colors.primaryFixed}
            iconColor={Colors.primary}
            title="Daily Reminder"
            subtitle="Get a nudge to review your tasks"
            rightElement={
              <Switch
                value={notificationEnabled}
                onValueChange={handleNotificationToggle}
                trackColor={{ false: Colors.outlineVariant, true: Colors.primaryContainer }}
                thumbColor={Colors.white}
              />
            }
          />
          {notificationEnabled && (
            <SettingRow
              icon="clock-outline"
              iconBg={Colors.surfaceContainerHigh}
              iconColor={Colors.onSurfaceVariant}
              title="Notification Time"
              subtitle={formatTime(notificationTime)}
              onPress={() => setShowTimePicker(true)}
              rightElement={
                <Text style={styles.timeValue}>{formatTime(notificationTime)}</Text>
              }
            />
          )}
          <View style={styles.divider} />
          <SettingRow
            icon="bell-badge-outline"
            iconBg={Colors.primaryFixed}
            iconColor={Colors.primary}
            title="Test Notification"
            subtitle="Send a sample to see how it looks"
            onPress={handleTestNotification}
          />
        </View>

        {showTimePicker && (
          <DateTimePicker
            value={parseTime(notificationTime)}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleTimeChange}
          />
        )}

        {/* Data Portability */}
        <Text style={styles.sectionHeader}>Data Portability</Text>
        <View style={styles.card}>
          <SettingRow
            icon="download-outline"
            iconBg={Colors.secondaryFixed}
            iconColor={Colors.secondary}
            title="Export data as JSON"
            subtitle="Save a backup to your device"
            onPress={handleExport}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="upload-outline"
            iconBg={Colors.secondaryFixed}
            iconColor={Colors.secondary}
            title="Import data from JSON"
            subtitle="Restore a previous backup"
            onPress={handleImport}
          />
        </View>

        {/* Danger Zone */}
        <Text style={[styles.sectionHeader, { color: Colors.tertiary }]}>Danger Zone</Text>
        <TouchableOpacity style={styles.dangerCard} onPress={handleEraseAll} activeOpacity={0.8}>
          <View style={styles.dangerIcon}>
            <MaterialCommunityIcons name="delete-forever-outline" size={24} color={Colors.onTertiary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.dangerTitle}>Erase all app data</Text>
            <Text style={styles.dangerSubtitle}>This action cannot be undone.</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.onTertiary} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 18,
    fontFamily: Typography.fontHeadline,
    color: Colors.primary,
    letterSpacing: -0.5,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.md, paddingTop: Spacing.sm },
  sectionHeader: {
    fontSize: 11,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.outline,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
    paddingHorizontal: 4,
  },
  section: { marginBottom: Spacing.sm },
  sectionLabel: {
    fontSize: 11,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.outline,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: Spacing.sm,
  },
  infoCard: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.xl,
    padding: Spacing.md,
  },
  infoText: {
    fontSize: 14,
    fontFamily: Typography.fontBody,
    color: Colors.onSurfaceVariant,
    lineHeight: 22,
  },
  bold: {
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.onSurface,
  },
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    ...Shadow.card,
    marginBottom: Spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  settingIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  settingText: { flex: 1 },
  settingTitle: {
    fontSize: 15,
    fontFamily: Typography.fontBodyMedium,
    color: Colors.onSurface,
  },
  settingSubtitle: {
    fontSize: 12,
    fontFamily: Typography.fontBody,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  timeValue: {
    fontSize: 16,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceContainerLow,
    marginHorizontal: Spacing.md,
  },
  dangerCard: {
    backgroundColor: `${Colors.tertiaryFixed}60`,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: `${Colors.tertiaryContainer}40`,
    marginBottom: Spacing.sm,
  },
  dangerIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.tertiaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  dangerTitle: {
    fontSize: 15,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.onSurface,
  },
  dangerSubtitle: {
    fontSize: 12,
    fontFamily: Typography.fontBody,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  versionWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.xs,
  },
  versionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  versionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  versionText: {
    fontSize: 11,
    fontFamily: Typography.fontBodySemiBold,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  versionTagline: {
    fontSize: 12,
    fontFamily: Typography.fontBody,
    color: Colors.outline,
  },
});
