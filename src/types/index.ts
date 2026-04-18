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
  createdAt: string;        // ISO timestamp
}

export interface AppSettings {
  notificationEnabled: boolean;
  notificationTime?: string; // "HH:MM" 24h
}

export interface AppState {
  tasks: Task[];
  ideas: Idea[];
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
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'RESET_ALL' };
