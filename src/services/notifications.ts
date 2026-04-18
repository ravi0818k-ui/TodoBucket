import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NOTIFICATION_IDENTIFIER, TASK_REMINDER_CHANNEL } from '../constants/keys';
import { loadTasks } from './storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function setupAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_IDENTIFIER, {
      name: 'Daily Reminder',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#005bbf',
    });
    await Notifications.setNotificationChannelAsync(TASK_REMINDER_CHANNEL, {
      name: 'Task Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#005bbf',
    });
  }
}

// ── Per-task reminder ─────────────────────────────────────────────────────────

/**
 * Schedules a one-time notification at the task's scheduled date+time.
 * Returns the notification identifier, or null if scheduling is not possible
 * (past time, no permission, or missing date/time).
 */
export async function scheduleTaskReminder(
  title: string,
  scheduledDate: string,
  scheduledTime: string
): Promise<string | null> {
  const [y, m, d] = scheduledDate.split('-').map(Number);
  const [h, min] = scheduledTime.split(':').map(Number);
  const triggerDate = new Date(y, m - 1, d, h, min, 0);

  // Don't schedule if the time is already in the past
  if (triggerDate <= new Date()) return null;

  const granted = await requestNotificationPermission();
  if (!granted) return null;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Todo Bucket',
      body: `Reminder: ${title}`,
      sound: true,
      ...(Platform.OS === 'android' ? { channelId: TASK_REMINDER_CHANNEL } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });

  return id;
}

/**
 * Cancels a previously scheduled per-task notification.
 */
export async function cancelTaskReminder(notificationId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Notification may have already fired or never existed
  }
}

async function buildReminderBody(): Promise<string> {
  const tasks = await loadTasks();
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const count = tasks.filter(t => t.status === 'scheduled' && t.scheduledDate === todayStr).length;
  if (count === 0) {
    return "No tasks scheduled for today. Enjoy your day!";
  }
  return `Today you have ${count} scheduled task${count !== 1 ? 's' : ''}, please complete!`;
}

export async function scheduleDailyReminder(timeString: string): Promise<void> {
  await cancelDailyReminder();
  const [hours, minutes] = timeString.split(':').map(Number);
  const body = await buildReminderBody();

  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION_IDENTIFIER,
    content: {
      title: 'Todo Bucket',
      body,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: hours,
      minute: minutes,
    },
  });
}

export async function cancelDailyReminder(): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDENTIFIER);
  } catch {
    // Notification may not exist yet
  }
}

export async function refreshReminder(
  enabled: boolean,
  timeString?: string
): Promise<void> {
  if (!enabled || !timeString) {
    await cancelDailyReminder();
    return;
  }
  const granted = await requestNotificationPermission();
  if (!granted) return;
  await scheduleDailyReminder(timeString);
}
