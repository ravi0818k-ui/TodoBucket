export type Priority = 1 | 2 | 3 | 4 | 5;

export type TaskStatus = 'unscheduled' | 'scheduled' | 'completed';

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority?: Priority;
  status: TaskStatus;
  scheduledDate?: string;   // ISO date string "YYYY-MM-DD"
  scheduledTime?: string;   // "HH:MM" 24h
  tags?: string[];          // subset of TAGS constant
  notificationId?: string;  // expo-notifications identifier for per-task reminder
  createdAt: string;        // ISO timestamp
  completedAt?: string;     // ISO timestamp
}

export interface Idea {
  id: string;
  title: string;
  description?: string;
  imageUri?: string;
  createdAt: string;        // ISO timestamp
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface RecurringTask {
  id: string;
  title: string;
  description?: string;
  frequency: RecurringFrequency;
  time: string;           // "HH:MM" 24h — required for all
  dayOfWeek?: number;     // 0=Sun..6=Sat (weekly only)
  dayOfMonth?: number;    // 1–31 (monthly, quarterly, yearly)
  month?: number;         // 1–12 (yearly only)
  notificationIds: string[];
  createdAt: string;
}

export interface AppSettings {
  notificationEnabled: boolean;
  notificationTime?: string; // "HH:MM" 24h
  theme?: string;            // ThemeName, defaults to 'pebble'
}

export interface CustomTag {
  id: string;
  name: string;
  color: string; // hex dot/accent color
}

export interface AppState {
  tasks: Task[];
  ideas: Idea[];
  recurringTasks: RecurringTask[];
  customTags: CustomTag[];
  settings: AppSettings;
  isLoaded: boolean;
}

export type AppAction =
  | { type: 'LOAD_ALL'; payload: Omit<AppState, 'isLoaded'> }
  | { type: 'ADD_TASK'; payload: Task }
  | { type: 'UPDATE_TASK'; payload: Task }
  | { type: 'DELETE_TASK'; payload: string }
  | { type: 'ADD_IDEA'; payload: Idea }
  | { type: 'DELETE_IDEA'; payload: string }
  | { type: 'ADD_RECURRING'; payload: RecurringTask }
  | { type: 'UPDATE_RECURRING'; payload: RecurringTask }
  | { type: 'DELETE_RECURRING'; payload: string }
  | { type: 'ADD_TAG'; payload: CustomTag }
  | { type: 'UPDATE_TAG'; payload: CustomTag }
  | { type: 'DELETE_TAG'; payload: string }
  | { type: 'REORDER_TAGS'; payload: CustomTag[] }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'RESET_ALL' };
