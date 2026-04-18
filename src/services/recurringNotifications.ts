import * as Notifications from 'expo-notifications';
import { RecurringTask, RecurringFrequency } from '../types';

// expo-notifications weekday: 1=Sunday, 2=Monday … 7=Saturday
function toExpoWeekday(dayOfWeek: number): number {
  return dayOfWeek + 1; // our 0=Sun maps to expo 1=Sun
}

function timeLabel(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function notifBody(task: RecurringTask): string {
  return task.description ? `${task.title} — ${task.description}` : task.title;
}

export async function scheduleRecurringNotifications(task: RecurringTask): Promise<string[]> {
  const [hour, minute] = task.time.split(':').map(Number);
  const title = '🔁 Recurring Reminder';
  const body = notifBody(task);
  const ids: string[] = [];

  try {
    switch (task.frequency) {
      case 'daily':
        ids.push(await Notifications.scheduleNotificationAsync({
          content: { title, body },
          trigger: { hour, minute, repeats: true },
        }));
        break;

      case 'weekly':
        ids.push(await Notifications.scheduleNotificationAsync({
          content: { title, body },
          trigger: { weekday: toExpoWeekday(task.dayOfWeek ?? 1), hour, minute, repeats: true },
        }));
        break;

      case 'monthly':
        ids.push(await Notifications.scheduleNotificationAsync({
          content: { title, body },
          trigger: { day: task.dayOfMonth ?? 1, hour, minute, repeats: true },
        }));
        break;

      case 'quarterly':
        // Schedule 4 yearly notifications — one per quarter start month
        for (const month of [1, 4, 7, 10]) {
          ids.push(await Notifications.scheduleNotificationAsync({
            content: { title, body },
            trigger: { month, day: task.dayOfMonth ?? 1, hour, minute, repeats: true },
          }));
        }
        break;

      case 'yearly':
        ids.push(await Notifications.scheduleNotificationAsync({
          content: { title, body },
          trigger: { month: task.month ?? 1, day: task.dayOfMonth ?? 1, hour, minute, repeats: true },
        }));
        break;
    }
  } catch (e) {
    console.warn('Failed to schedule recurring notification', e);
  }

  return ids;
}

export async function cancelRecurringNotifications(ids: string[]): Promise<void> {
  await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id)));
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function describeRecurring(task: RecurringTask): string {
  const t = timeLabel(task.time);
  switch (task.frequency) {
    case 'daily':
      return `Every day at ${t}`;
    case 'weekly':
      return `Every ${DAY_NAMES[task.dayOfWeek ?? 1]} at ${t}`;
    case 'monthly':
      return `Every month on the ${ordinal(task.dayOfMonth ?? 1)} at ${t}`;
    case 'quarterly':
      return `Every quarter on the ${ordinal(task.dayOfMonth ?? 1)} at ${t}`;
    case 'yearly':
      return `Every year on ${MONTH_NAMES[(task.month ?? 1) - 1]} ${ordinal(task.dayOfMonth ?? 1)} at ${t}`;
  }
}
