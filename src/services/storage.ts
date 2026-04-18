import AsyncStorage from '@react-native-async-storage/async-storage';
import { Task, Idea, AppSettings, RecurringTask, CustomTag } from '../types';
import { STORAGE_KEYS } from '../constants/keys';

// ─── Tasks ────────────────────────────────────────────────────────────────────

export async function loadTasks(): Promise<Task[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.TASKS);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

export async function saveTasks(tasks: Task[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
}

// ─── Ideas ────────────────────────────────────────────────────────────────────

export async function loadIdeas(): Promise<Idea[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.IDEAS);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

export async function saveIdeas(ideas: Idea[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.IDEAS, JSON.stringify(ideas));
}

// ─── Settings ─────────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: AppSettings = {
  notificationEnabled: false,
  notificationTime: '09:00',
};

export async function loadSettings(): Promise<AppSettings> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    return json ? { ...DEFAULT_SETTINGS, ...JSON.parse(json) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

// ─── Recurring Tasks ──────────────────────────────────────────────────────────

export async function loadRecurring(): Promise<RecurringTask[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.RECURRING);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

export async function saveRecurring(tasks: RecurringTask[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.RECURRING, JSON.stringify(tasks));
}

// ─── Custom Tags ──────────────────────────────────────────────────────────────

export const DEFAULT_TAGS: CustomTag[] = [
  { id: '1', name: 'Study',    color: '#3b82f6' },
  { id: '2', name: 'YouTube',  color: '#ef4444' },
  { id: '3', name: 'Personal', color: '#8b5cf6' },
  { id: '4', name: 'Job',      color: '#f59e0b' },
  { id: '5', name: 'Grocery',  color: '#22c55e' },
];

export async function loadTags(): Promise<CustomTag[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.TAGS);
    return json ? JSON.parse(json) : DEFAULT_TAGS;
  } catch {
    return DEFAULT_TAGS;
  }
}

export async function saveTags(tags: CustomTag[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(tags));
}

// ─── Full Load ────────────────────────────────────────────────────────────────

export async function loadAll() {
  const [tasks, ideas, recurringTasks, settings, customTags] = await Promise.all([
    loadTasks(),
    loadIdeas(),
    loadRecurring(),
    loadSettings(),
    loadTags(),
  ]);
  return { tasks, ideas, recurringTasks, settings, customTags };
}

// ─── Erase All ────────────────────────────────────────────────────────────────

export async function eraseAll(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.TASKS,
    STORAGE_KEYS.IDEAS,
    STORAGE_KEYS.RECURRING,
    STORAGE_KEYS.SETTINGS,
    STORAGE_KEYS.TAGS,
  ]);
}

// ─── Export / Import ──────────────────────────────────────────────────────────

export async function exportData(): Promise<string> {
  const data = await loadAll();
  return JSON.stringify(data, null, 2);
}

export interface ImportedData {
  tasks: Task[];
  ideas: Idea[];
  settings: AppSettings;
}

export function validateImport(raw: unknown): ImportedData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.tasks) || !Array.isArray(obj.ideas)) return null;
  if (typeof obj.settings !== 'object' || obj.settings === null) return null;
  return {
    tasks: obj.tasks as Task[],
    ideas: obj.ideas as Idea[],
    settings: { ...DEFAULT_SETTINGS, ...(obj.settings as Partial<AppSettings>) },
  };
}

export async function importData(data: ImportedData): Promise<void> {
  await Promise.all([
    saveTasks(data.tasks),
    saveIdeas(data.ideas),
    saveSettings(data.settings),
  ]);
}
