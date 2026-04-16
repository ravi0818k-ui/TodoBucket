import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NOTIFICATION_IDENTIFIER } from '../constants/keys';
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
  }
}

async function buildReminderBody(): Promise<string> {
  const tasks = await loadTasks();
  const scheduled = tasks.filter(t => t.status === 'scheduled').length;
  if (scheduled === 0) {
    return "No scheduled tasks today. Add one to stay on track!";
  }
  return `Hey, you have ${scheduled} scheduled task${scheduled !== 1 ? 's' : ''} to complete!`;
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
