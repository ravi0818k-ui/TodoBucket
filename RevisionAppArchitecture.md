# Revision App — Architecture Reference Guide

> Blueprint derived from **Todo Bucket** (React Native / Expo). This document captures every
> architectural pattern, state management approach, notification implementation detail, and
> bug-fix lesson so the Revision App can be built on proven foundations.

---

## Table of Contents

1. [Tech Stack & Versions](#tech-stack--versions)
2. [Project Scaffolding](#project-scaffolding)
3. [App Entry & Provider Hierarchy](#app-entry--provider-hierarchy)
4. [State Management (Context + useReducer)](#state-management)
5. [Data Models & TypeScript Types](#data-models)
6. [AsyncStorage Persistence Layer](#asyncstorage-persistence-layer)
7. [Navigation Architecture](#navigation-architecture)
8. [Theming System](#theming-system)
9. [Component Architecture](#component-architecture)
10. [Notification System (Full Detail)](#notification-system)
11. [Recurring Notifications](#recurring-notifications)
12. [Data Portability (Export/Import)](#data-portability)
13. [Bug Fixes & Lessons Learned](#bug-fixes--lessons-learned)
14. [Code Patterns & Conventions](#code-patterns--conventions)
15. [Performance Considerations](#performance-considerations)

---

## 1. Tech Stack & Versions <a id="tech-stack--versions"></a>

```
expo:                    ~54.0.33
react:                   19.1.0
react-native:            0.81.5
typescript:              ~5.9.2
@react-navigation/native: ^7.2.2
@react-navigation/stack:  ^7.8.10
@react-navigation/bottom-tabs: ^7.15.9
@react-native-async-storage/async-storage: 2.2.0
expo-notifications:      ~0.32.16
expo-crypto:             ~15.0.8
expo-file-system:        ~19.0.21
expo-document-picker:    ~14.0.8
expo-sharing:            ~14.0.8
react-native-reanimated: ~4.1.1
react-native-gesture-handler: ~2.28.0
react-native-safe-area-context: ~5.6.0
react-native-screens:    ~4.16.0
@react-native-community/datetimepicker: 8.4.4
@expo/vector-icons:      ^15.0.3 (MaterialCommunityIcons)
@expo-google-fonts/inter: ^0.4.2
@expo-google-fonts/manrope: ^0.4.2
victory-native:          ^41.20.2 (charts)
react-native-svg:        ^15.12.1
```

**Key config**: `newArchEnabled: true`, strict TypeScript, Expo managed workflow, EAS Build.

---

## 2. Project Scaffolding <a id="project-scaffolding"></a>

```
Root/
├── App.tsx              # Root: fonts → providers → navigation
├── index.ts            # registerRootComponent(App)
├── app.json            # Expo config (plugins, permissions, channels)
├── package.json
├── tsconfig.json       # extends expo/tsconfig.base, strict: true
├── eas.json            # EAS Build profiles
├── assets/             # icon.png, adaptive-icon.png, splash-icon.png
└── src/
    ├── types/index.ts           # All interfaces & type unions
    ├── constants/
    │   ├── keys.ts              # Storage keys + notification identifiers
    │   ├── theme.ts             # Design tokens (Colors, Typography, Radius, Spacing, Shadow)
    │   └── themes.ts            # Multi-theme definitions + helpers
    ├── context/
    │   ├── AppContext.tsx        # Global state provider (useReducer + persistence)
    │   ├── ThemeContext.tsx      # Theme derivation from settings
    │   └── ToastContext.tsx      # In-app toast overlay
    ├── hooks/                    # Custom hooks (empty in base, for future use)
    ├── navigation/
    │   ├── RootNavigator.tsx     # Stack navigator
    │   ├── BottomTabNavigator.tsx # Tab navigator + custom tab bar
    │   └── navigationRef.ts      # Imperative navigation for deep links
    ├── screens/                  # One file per screen
    ├── components/               # Reusable UI components
    └── services/
        ├── storage.ts            # AsyncStorage CRUD
        ├── notifications.ts      # Daily + per-item notifications
        ├── recurringNotifications.ts # Repeating notification scheduling
        └── dataPortability.ts    # JSON export/import
```

---

## 3. App Entry & Provider Hierarchy <a id="app-entry--provider-hierarchy"></a>

The provider order is critical. Inner providers can access outer ones.

```tsx
// App.tsx
export default function App() {
  const [fontsLoaded] = useFonts({ ... });
  if (!fontsLoaded) return <LoadingSpinner />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>    {/* 1. Gesture system */}
      <SafeAreaProvider>                              {/* 2. Safe area insets */}
        <AppProvider>                                 {/* 3. Global state (loads from storage) */}
          <ToastProvider>                             {/* 4. Toast overlay */}
            <ThemeProvider>                           {/* 5. Theme (reads settings from AppContext) */}
              <AppContent />                          {/* 6. Navigation + screens */}
            </ThemeProvider>
          </ToastProvider>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

**AppContent** (separate component so it can use hooks from providers above):
- Shows loading spinner until `state.isLoaded === true`
- Sets up notification response listener (deep link to Home on tap)
- Renders `<NavigationContainer ref={navigationRef}>` + `<RootNavigator />`

**Why this order matters:**
- `ThemeProvider` reads `state.settings.theme` from `AppContext` → must be inside `AppProvider`
- `ToastProvider` renders an absolute-positioned banner → must be inside `SafeAreaProvider`
- `GestureHandlerRootView` must wrap everything for gesture-based components

---

## 4. State Management <a id="state-management"></a>

### Pattern: Context + useReducer + Side-Effect Watchers

```tsx
// context/AppContext.tsx

const initialState: AppState = {
  tasks: [],
  ideas: [],
  recurringTasks: [],
  customTags: DEFAULT_TAGS,
  settings: { notificationEnabled: false, notificationTime: '09:00' },
  isLoaded: false,   // ← Prevents rendering/saving until storage is loaded
};

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'LOAD_ALL':      return { ...state, ...action.payload, isLoaded: true };
    case 'ADD_TASK':      return { ...state, tasks: [action.payload, ...state.tasks] };
    case 'UPDATE_TASK':   return { ...state, tasks: state.tasks.map(t => t.id === action.payload.id ? action.payload : t) };
    case 'DELETE_TASK':   return { ...state, tasks: state.tasks.filter(t => t.id !== action.payload) };
    // ... same pattern for ideas, recurring, tags, settings
    case 'RESET_ALL':     return { ...initialState, isLoaded: true };
    default:              return state;
  }
}
```

### Load Sequence (on mount)

```tsx
useEffect(() => {
  (async () => {
    await setupAndroidChannel();     // Create notification channels FIRST
    const data = await loadAll();    // Parallel load from AsyncStorage
    dispatch({ type: 'LOAD_ALL', payload: data });
  })();
}, []);
```

### Persistence via useEffect Watchers

Each data slice has its own watcher that saves on change:

```tsx
useEffect(() => {
  if (!state.isLoaded) return;  // ← CRITICAL: skip initial render before data loads
  saveTasks(state.tasks);
  // Also refresh notifications when tasks change
  if (state.settings.notificationEnabled && state.settings.notificationTime) {
    refreshReminder(state.settings.notificationEnabled, state.settings.notificationTime);
  }
}, [state.tasks]);

useEffect(() => {
  if (!state.isLoaded) return;
  saveIdeas(state.ideas);
}, [state.ideas]);

useEffect(() => {
  if (!state.isLoaded) return;
  saveSettings(state.settings);
  refreshReminder(state.settings.notificationEnabled, state.settings.notificationTime);
}, [state.settings]);
```

### Why `isLoaded` Guard Matters

Without it, the initial empty state would overwrite stored data on first render.
The sequence is: mount → initial state (empty) → useEffect fires → saves empty → data lost.
With guard: mount → initial state → watchers skip → LOAD_ALL dispatched → isLoaded=true → subsequent changes save correctly.

### Exposed API (useCallback-wrapped)

```tsx
const addTask = useCallback((task: Task) => dispatch({ type: 'ADD_TASK', payload: task }), []);
const updateTask = useCallback((task: Task) => dispatch({ type: 'UPDATE_TASK', payload: task }), []);
const deleteTask = useCallback((id: string) => dispatch({ type: 'DELETE_TASK', payload: id }), []);
// ... etc for all entities
```

These are exposed via context so screens never call `dispatch` directly.

---

## 5. Data Models <a id="data-models"></a>

### Task (core entity)
```typescript
interface Task {
  id: string;                  // randomUUID() from expo-crypto
  title: string;
  description?: string;
  priority?: 1 | 2 | 3 | 4 | 5;
  status: 'unscheduled' | 'scheduled' | 'completed';
  scheduledDate?: string;      // "YYYY-MM-DD" (ISO date, no timezone)
  scheduledTime?: string;      // "HH:MM" 24h format
  tags?: string[];             // tag names (single-select in current UI)
  notificationId?: string;     // expo-notifications scheduled ID
  createdAt: string;           // new Date().toISOString()
  completedAt?: string;        // set when marked complete
}
```

### RecurringTask
```typescript
interface RecurringTask {
  id: string;
  title: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  time: string;               // "HH:MM" — notification trigger time
  dayOfWeek?: number;         // 0=Sun..6=Sat (weekly only)
  dayOfMonth?: number;        // 1–31 (monthly/quarterly/yearly)
  month?: number;             // 1–12 (yearly only)
  notificationIds: string[];  // array because quarterly = 4 notifications
  createdAt: string;
}
```

### Idea
```typescript
interface Idea {
  id: string;
  title: string;
  description?: string;
  imageUri?: string;           // reserved for future image attachment
  createdAt: string;
}
```

### CustomTag
```typescript
interface CustomTag {
  id: string;
  name: string;
  color: string;              // hex color for dot/accent
}
```

### AppSettings
```typescript
interface AppSettings {
  notificationEnabled: boolean;
  notificationTime?: string;  // "HH:MM" 24h — daily reminder time
  theme?: string;             // ThemeName ('pebble' | 'night' | 'blossom' | 'sage' | 'graphite')
}
```

### Action Union (Discriminated Union Pattern)
```typescript
type AppAction =
  | { type: 'LOAD_ALL'; payload: Omit<AppState, 'isLoaded'> }
  | { type: 'ADD_TASK'; payload: Task }
  | { type: 'UPDATE_TASK'; payload: Task }
  | { type: 'DELETE_TASK'; payload: string }
  // ... same pattern for each entity
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'RESET_ALL' };
```

---

## 6. AsyncStorage Persistence Layer <a id="asyncstorage-persistence-layer"></a>

### Storage Keys (centralized in constants/keys.ts)
```typescript
export const STORAGE_KEYS = {
  TASKS: 'todo_bucket_tasks',
  IDEAS: 'todo_bucket_ideas',
  RECURRING: 'todo_bucket_recurring',
  SETTINGS: 'todo_bucket_settings',
  TAGS: 'todo_bucket_tags',
} as const;
```

### CRUD Pattern (each entity follows this exactly)
```typescript
export async function loadTasks(): Promise<Task[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.TASKS);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];  // ← Silent fallback on corruption
  }
}

export async function saveTasks(tasks: Task[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
}
```

### Batch Load (parallel for speed)
```typescript
export async function loadAll() {
  const [tasks, ideas, recurringTasks, settings, customTags] = await Promise.all([
    loadTasks(), loadIdeas(), loadRecurring(), loadSettings(), loadTags(),
  ]);
  return { tasks, ideas, recurringTasks, settings, customTags };
}
```

### Erase All (for reset)
```typescript
export async function eraseAll(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.TASKS, STORAGE_KEYS.IDEAS, STORAGE_KEYS.RECURRING,
    STORAGE_KEYS.SETTINGS, STORAGE_KEYS.TAGS,
  ]);
}
```

### Settings Merge Pattern
```typescript
const DEFAULT_SETTINGS: AppSettings = { notificationEnabled: false, notificationTime: '09:00' };

export async function loadSettings(): Promise<AppSettings> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    return json ? { ...DEFAULT_SETTINGS, ...JSON.parse(json) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}
```

**Key lesson**: Always merge with defaults so new settings fields don't break existing installs.

---

## 7. Navigation Architecture <a id="navigation-architecture"></a>

### Structure
```
RootNavigator (Stack, headerShown: false)
├── MainTabs (BottomTabNavigator)
│   ├── Home        — "The Bucket" (unscheduled)
│   ├── Scheduled   — Calendar + list view
│   ├── Recurring   — Routines
│   ├── Report      — Analytics
│   ├── Completed   — Archive
│   └── Idea        — Quick capture
└── Settings        — Full-page (presentation: 'card')
```

### Custom Tab Bar (scrollable, themed)
- Uses `createBottomTabNavigator` with custom `tabBar` prop
- `<ScrollView horizontal>` allows 6+ tabs without cramping
- Active tab gets `primaryFixed` background + `primary` text
- Pill-shaped (`borderRadius: Radius.xl`)
- Floating style: absolute positioned at bottom with padding, rounded shell, shadow

### Imperative Navigation (for notifications)
```typescript
// navigation/navigationRef.ts
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToHome() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs');
  }
}
```

Used in `App.tsx`:
```tsx
useEffect(() => {
  const sub = Notifications.addNotificationResponseReceivedListener(() => {
    navigateToHome();
  });
  return () => sub.remove();
}, []);
```

### Type Safety
```typescript
export type RootStackParamList = { MainTabs: undefined; Settings: undefined; };
export type BottomTabParamList = { Home: undefined; Scheduled: undefined; ... };
```

---

## 8. Theming System <a id="theming-system"></a>

### Theme Definition (Material Design 3 tokens)
Each theme is a flat object with ~40+ color tokens:
```typescript
export const pebble = {
  primary: '#005bbf',
  primaryContainer: '#1a73e8',
  primaryFixed: '#d8e2ff',       // for active chip backgrounds
  onPrimary: '#ffffff',
  surface: '#f8f9fa',
  surfaceContainer: '#edeeef',
  surfaceContainerLow: '#f3f4f5', // input backgrounds
  surfaceContainerLowest: '#ffffff', // card backgrounds
  onSurface: '#191c1d',          // primary text
  onSurfaceVariant: '#414754',   // secondary text
  outline: '#727785',            // tertiary text / borders
  outlineVariant: '#c1c6d6',    // subtle borders
  isDark: false,                  // ← drives dark mode logic
  // ... tertiary, error, inverse, etc.
};
```

### Theme Context
```tsx
export function ThemeProvider({ children }) {
  const { state } = useApp();
  const themeName = (state.settings.theme ?? 'pebble') as ThemeName;

  const value = useMemo(() => {
    const colors = THEMES[themeName] ?? THEMES.pebble;
    return {
      colors,
      themeName,
      isDark: colors.isDark,
      priorityColors: priorityColorsForTheme(colors.isDark),
    };
  }, [themeName]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
```

### Priority Colors (adapt to dark/light)
```typescript
export const priorityColorsForTheme = (isDark: boolean) =>
  isDark
    ? { 1: { bg: '#4a1a18', text: '#ffb4a9' }, ... }
    : { 1: { bg: '#ffdad5', text: '#930004' }, ... };
```

### Memoized StyleSheet Pattern (IMPORTANT)
Every component that uses theme colors creates styles via:
```tsx
function MyComponent() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  // ...
}

function createStyles(c: AppColors) {
  return StyleSheet.create({ ... });
}
```
This ensures styles only recompute when theme changes, not on every render.

### Theme Switching
- Settings → Dark Mode toggle → sets theme to 'night' or back to light variant
- Settings → Theme swatches → updates `settings.theme`
- Shows only dark themes when dark mode is on, only light themes when off
- Instant switch (no restart), driven by context re-render

---

## 9. Component Architecture <a id="component-architecture"></a>

### Reusable Components

| Component | Purpose | Key Props |
|-----------|---------|-----------|
| `TopAppBar` | Shared header | `showBack`, `showSettings`, `showMenu`, `rightElement` |
| `TaskCard` | Expandable task item | `task`, `onCheck`, `onEdit`, `onDelete`, `onSchedule`, `onReschedule` |
| `IdeaCard` | Idea item with convert action | `idea`, `onMakeTodo`, `onDelete` |
| `FAB` | Floating action button | `onPress` |
| `EmptyState` | Empty list placeholder | `icon`, `title`, `subtitle` |
| `ConfirmDialog` | Confirmation modal | `visible`, `title`, `message`, `onConfirm`, `onCancel` |
| `TaskFormModal` | Add/Edit/Schedule form | `visible`, `mode`, `initialTask`, `onClose`, `onSave` |
| `RecurringFormModal` | Recurring task form | `visible`, `initialTask`, `onClose`, `onSave` |
| `PrioritySelector` | Priority 1-5 pills | `value`, `onChange` |
| `TagSelector` | Tag chip multi-select | `selected`, `onChange` |

### Modal Pattern (Bottom Sheet Style)
```tsx
<Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
  <KeyboardAvoidingView style={overlay} behavior="padding" keyboardVerticalOffset={...}>
    <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />  {/* backdrop dismiss */}
    <View style={sheet}>
      <View style={handle} />   {/* drag indicator */}
      <View style={header}>...</View>
      <ScrollView keyboardShouldPersistTaps="handled">
        {/* form content */}
      </ScrollView>
    </View>
  </KeyboardAvoidingView>
</Modal>
```

### Expandable Card Pattern (LayoutAnimation)
```tsx
// Enable on Android
if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

function toggle() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  setExpanded(v => !v);
}
```

### FAB Positioning (above tab bar)
```tsx
const TAB_BAR_FIXED_HEIGHT = 79 + 16; // measured from custom tab bar
const bottom = insets.bottom + TAB_BAR_FIXED_HEIGHT;
// Position: absolute, right: 24, bottom: calculated
```

### Toast System
- Context-based: `showToast({ message, type, action?, duration? })`
- Types: 'success' (green), 'danger' (red), 'info' (blue)
- Animated entry: spring translateY + fade opacity
- Auto-dismiss: 2500ms (no action) or 4000ms (with action)
- Optional action button (e.g., "Undo")

---

## 10. Notification System (Full Detail) <a id="notification-system"></a>

### Setup (runs on app start, BEFORE data load)

```typescript
// Must be called at module level (outside component)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});
```

### Android Channel Creation (REQUIRED before scheduling)
```typescript
export async function setupAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('todo_bucket_daily_reminder', {
      name: 'Daily Reminder',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#005bbf',
    });
    await Notifications.setNotificationChannelAsync('todo_bucket_task_reminder', {
      name: 'Task Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#005bbf',
    });
  }
}
```

**Bug fix**: Channels must be created before any `scheduleNotificationAsync` call. If called after,
Android silently drops the notification. We call `setupAndroidChannel()` in `AppProvider` mount
effect BEFORE `loadAll()`.

### Permission Request
```typescript
export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}
```

### Daily Reminder (Repeating)
```typescript
export async function scheduleDailyReminder(timeString: string): Promise<void> {
  await cancelDailyReminder();  // ← Always cancel existing first
  const [hours, minutes] = timeString.split(':').map(Number);
  const body = await buildReminderBody();  // Counts today's scheduled tasks

  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION_IDENTIFIER,  // Fixed ID so we can cancel it
    content: { title: 'Todo Bucket', body, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: hours,
      minute: minutes,
    },
  });
}
```

**Key insight**: Using a fixed `identifier` means rescheduling automatically replaces the old one.
We still call `cancelDailyReminder()` first as a safety measure.

### Per-Task One-Time Reminder
```typescript
export async function scheduleTaskReminder(
  title: string, scheduledDate: string, scheduledTime: string
): Promise<string | null> {
  const [y, m, d] = scheduledDate.split('-').map(Number);
  const [h, min] = scheduledTime.split(':').map(Number);
  const triggerDate = new Date(y, m - 1, d, h, min, 0);

  // BUG FIX: Don't schedule if time is in the past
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
```

### Cancel Pattern
```typescript
export async function cancelTaskReminder(notificationId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Notification may have already fired or ID may be stale — silent ignore
  }
}
```

### Refresh Flow (called when tasks or settings change)
```typescript
export async function refreshReminder(enabled: boolean, timeString?: string): Promise<void> {
  if (!enabled || !timeString) {
    await cancelDailyReminder();
    return;
  }
  const granted = await requestNotificationPermission();
  if (!granted) return;
  await scheduleDailyReminder(timeString);
}
```

### Notification Response (Deep Link)
```tsx
// In AppContent (inside NavigationContainer)
useEffect(() => {
  const sub = Notifications.addNotificationResponseReceivedListener(() => {
    navigateToHome();  // Uses imperative navigationRef
  });
  return () => sub.remove();
}, []);
```

---

## 11. Recurring Notifications <a id="recurring-notifications"></a>

### Frequency-to-Trigger Mapping

```typescript
switch (task.frequency) {
  case 'daily':
    // trigger: { hour, minute, repeats: true }
    break;
  case 'weekly':
    // trigger: { weekday: toExpoWeekday(dayOfWeek), hour, minute, repeats: true }
    // expo weekday: 1=Sun, 2=Mon ... 7=Sat  (our dayOfWeek: 0=Sun..6=Sat)
    break;
  case 'monthly':
    // trigger: { day: dayOfMonth, hour, minute, repeats: true }
    break;
  case 'quarterly':
    // 4 separate notifications for India quarters (Apr, Jul, Oct, Jan)
    for (const month of [4, 7, 10, 1]) {
      // trigger: { month, day: dayOfMonth, hour, minute, repeats: true }
    }
    break;
  case 'yearly':
    // trigger: { month, day: dayOfMonth, hour, minute, repeats: true }
    break;
}
```

### Weekday Conversion (BUG FIX)
```typescript
// Our model: 0=Sunday, 1=Monday ... 6=Saturday
// Expo expects: 1=Sunday, 2=Monday ... 7=Saturday
function toExpoWeekday(dayOfWeek: number): number {
  return dayOfWeek + 1;
}
```

### Edit Flow (cancel old → schedule new)
```typescript
if (editingTask) {
  await cancelRecurringNotifications(editingTask.notificationIds);  // Cancel ALL old
  const notificationIds = granted ? await scheduleRecurringNotifications({ ...editingTask, ...data }) : [];
  updateRecurring({ ...editingTask, ...data, notificationIds });
}
```

### Quarterly Design Decision
Quarterly uses 4 notifications because expo-notifications has no "every 3 months" trigger.
Each notification is scheduled for a specific month + day + time, repeating yearly.
IDs are stored as array: `notificationIds: string[]`.

### Human-Readable Description
```typescript
export function describeRecurring(task: RecurringTask): string {
  switch (task.frequency) {
    case 'daily':     return `Every day at ${timeLabel}`;
    case 'weekly':    return `Every ${DAY_NAMES[dayOfWeek]} at ${timeLabel}`;
    case 'monthly':   return `Every month on the ${ordinal(dayOfMonth)} at ${timeLabel}`;
    case 'quarterly': return `Every quarter on the ${ordinal(dayOfMonth)} at ${timeLabel}`;
    case 'yearly':    return `Every year on ${MONTH} ${ordinal(day)} at ${timeLabel}`;
  }
}
```

---

## 12. Data Portability <a id="data-portability"></a>

### Export Flow
```typescript
export async function exportToFile(): Promise<{ success: boolean; error?: string }> {
  const json = await exportData();  // JSON.stringify(loadAll(), null, 2)
  
  // Write to cache directory (not permanent storage)
  const file = new File(Paths.cache, `backup_${Date.now()}.json`);
  file.create();
  file.write(json);

  // Use OS share sheet
  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) return { success: false, error: 'Sharing not available' };
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export' });
  return { success: true };
}
```

### Import Flow
```typescript
export async function importFromFile(): Promise<{ success: boolean; error?: string }> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,  // ← Important for Android scoped storage
  });
  if (result.canceled) return { success: false, error: 'No file selected.' };

  const file = new File(result.assets[0].uri);
  const content = await file.text();
  const parsed = JSON.parse(content);
  const validated = validateImport(parsed);  // Type-check structure
  if (!validated) return { success: false, error: 'Invalid format.' };

  await importData(validated);  // Overwrites storage
  return { success: true };
}
```

### Validation (prevents crash from malformed files)
```typescript
export function validateImport(raw: unknown): ImportedData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.tasks) || !Array.isArray(obj.ideas)) return null;
  if (typeof obj.settings !== 'object' || obj.settings === null) return null;
  return { tasks, ideas, settings: { ...DEFAULT_SETTINGS, ...obj.settings } };
}
```

---

## 13. Bug Fixes & Lessons Learned <a id="bug-fixes--lessons-learned"></a>

### 1. Notification Channels Must Be Created Before Scheduling (Android)
**Problem**: Notifications were silently dropped on Android.
**Root Cause**: `scheduleNotificationAsync` was called before the channel existed.
**Fix**: Call `setupAndroidChannel()` as the FIRST async operation in AppProvider mount,
before `loadAll()`. Channel creation is idempotent — safe to call every launch.

### 2. Past-Time Notification Scheduling Crash
**Problem**: Scheduling a notification for a time that's already passed throws on some devices.
**Root Cause**: User picks today + a time earlier than now.
**Fix**: Guard in `scheduleTaskReminder`:
```typescript
if (triggerDate <= new Date()) return null;
```
The UI still allows it (user might be in a different timezone), but we silently skip scheduling.

### 3. AsyncStorage Overwrite on First Render
**Problem**: All stored data wiped on app launch.
**Root Cause**: useEffect watchers fire on mount with initial empty state, saving `[]` to storage.
**Fix**: `isLoaded` boolean guard — all persistence watchers have:
```typescript
if (!state.isLoaded) return;
```

### 4. Notification Not Cancelled on Task Delete/Complete
**Problem**: Orphan notifications fire after task is removed.
**Fix**: Always cancel notification before modifying task status:
```typescript
if (task.notificationId) cancelTaskReminder(task.notificationId);
deleteTask(task.id);
```
Same pattern for complete:
```typescript
if (task.notificationId) cancelTaskReminder(task.notificationId);
updateTask({ ...task, status: 'completed', notificationId: undefined });
```

### 5. Expo Weekday Mismatch
**Problem**: Weekly recurring notifications fire on wrong day.
**Root Cause**: Our model uses 0=Sunday, expo uses 1=Sunday.
**Fix**: `toExpoWeekday(dayOfWeek) = dayOfWeek + 1`

### 6. Android Edge-to-Edge + Status Bar
**Problem**: Content overlaps status bar on Android with edge-to-edge enabled.
**Fix**: 
- `edgeToEdgeEnabled: true` in app.json
- `useSafeAreaInsets()` for top padding in TopAppBar
- `translucent: false` + explicit `backgroundColor` in status bar config
- `softwareKeyboardLayoutMode: "pan"` to prevent keyboard overlap issues

### 7. Keyboard Dismissal in Modals
**Problem**: Tapping outside input doesn't dismiss keyboard, tapping buttons inside
ScrollView doesn't work while keyboard is open.
**Fix**: `keyboardShouldPersistTaps="handled"` on all ScrollViews containing inputs.

### 8. LayoutAnimation on Android
**Problem**: `LayoutAnimation` crashes on Android without explicit opt-in.
**Fix**: At module level (not inside component):
```typescript
if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}
```

### 9. Cancel Notification Crash (Already Fired)
**Problem**: `cancelScheduledNotificationAsync` throws if notification already fired.
**Fix**: Wrap in try/catch with empty catch:
```typescript
try { await Notifications.cancelScheduledNotificationAsync(id); } catch { }
```

### 10. Quarterly Notification Cancellation
**Problem**: Editing quarterly task only cancels one notification, leaving 3 orphans.
**Fix**: Store ALL notification IDs in array, cancel all on edit/delete:
```typescript
await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id)));
```

### 11. DateTimePicker Display Differences
**Problem**: DateTimePicker renders differently (and sometimes broken) across platforms.
**Fix**: Use `display={Platform.OS === 'ios' ? 'spinner' : 'default'}` for consistent behavior.

### 12. Tag Filtering Single-Select Behavior
**Problem**: Multi-tag filter creates confusing AND/OR logic.
**Decision**: Tags are single-select for filtering (tap to activate, tap again to deactivate).
In TagSelector component for task creation, it also operates as single-select:
```typescript
function toggle(name: string) {
  onChange(selected.includes(name) ? [] : [name]);
}
```

### 13. Daily Reminder Body Goes Stale
**Problem**: The daily reminder body says "0 tasks today" even when tasks exist.
**Root Cause**: Body is computed at scheduling time, not at fire time.
**Partial Fix**: Re-schedule (refresh) the daily reminder whenever tasks array changes.
This updates the body. Still stale if tasks are added after scheduling but before firing.

### 14. Predictive Back Gesture Interference
**Problem**: Android predictive back gesture conflicts with stack navigation.
**Fix**: `"predictiveBackGestureEnabled": false` in app.json android config.

---

## 14. Code Patterns & Conventions <a id="code-patterns--conventions"></a>

### File Naming
- Components: PascalCase (`TaskCard.tsx`, `FAB.tsx`)
- Screens: PascalCase + "Screen" suffix (`HomeScreen.tsx`)
- Services: camelCase (`notifications.ts`, `storage.ts`)
- Constants: camelCase (`theme.ts`, `keys.ts`)
- Types: `index.ts` in types folder (single export point)

### Component Structure
```tsx
// 1. Imports
// 2. Platform setup (LayoutAnimation enable)
// 3. Constants / helper functions
// 4. Sub-components (if screen-specific)
// 5. Main exported component
// 6. createStyles function (always at bottom)
```

### ID Generation
```typescript
import { randomUUID } from 'expo-crypto';
const id = randomUUID();  // Cryptographically random UUID v4
```

### Date/Time String Formats (CONSISTENT everywhere)
- Date: `"YYYY-MM-DD"` (ISO date string, no timezone)
- Time: `"HH:MM"` (24-hour format)
- Timestamp: `new Date().toISOString()` (full ISO with timezone)

### Date Formatting Helper
```typescript
function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
```
**Why split manually?** `new Date("2024-03-15")` can have timezone issues. 
Constructing via `new Date(y, m-1, d)` uses local timezone consistently.

### Truncation Helper
```typescript
function truncate(s: string, n = 28): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
}
```

### useCallback for Context Functions
All dispatch wrappers use `useCallback` with empty deps to maintain referential stability:
```typescript
const addTask = useCallback((task: Task) => dispatch({ type: 'ADD_TASK', payload: task }), []);
```

### Conditional Styling
```tsx
<View style={[styles.chip, active && styles.chipActive]}>
<Text style={[styles.label, active && { color: tag.color }]}>
```

### Android Permission Declaration (app.json)
```json
"permissions": [
  "android.permission.POST_NOTIFICATIONS",
  "android.permission.RECEIVE_BOOT_COMPLETED",
  "android.permission.VIBRATE"
]
```

### Expo Plugins (app.json)
```json
"plugins": [
  "expo-font",
  "@react-native-community/datetimepicker",
  ["expo-notifications", { "icon": "./assets/icon.png", "color": "#005bbf", "defaultChannel": "..." }]
]
```

---

## 15. Performance Considerations <a id="performance-considerations"></a>

### Memoized Styles
Every themed component:
```tsx
const styles = useMemo(() => createStyles(colors), [colors]);
```
Only recomputes when theme changes (rare), not on every render.

### useCallback for Dispatch Actions
Prevents unnecessary re-renders of child components that receive these as props.

### Parallel AsyncStorage Loads
```typescript
const [...] = await Promise.all([loadTasks(), loadIdeas(), ...]);
```
5 parallel reads vs 5 sequential — measurable improvement on slower devices.

### Conditional Rendering (not hidden with opacity)
Empty states, search bars, sort chips are conditionally rendered:
```tsx
{sortVisible && <View>...</View>}
```
Not `opacity: 0` or `display: none` equivalent — completely unmounted.

### ScrollView Optimization
- `showsVerticalScrollIndicator={false}` — prevents layout thrashing from indicator
- `keyboardShouldPersistTaps="handled"` — prevents double-tap issues
- `bounces={false}` on horizontal ScrollViews — prevents overscroll artifacts

### List Rendering
Currently uses `.map()` inside ScrollView (not FlatList). Acceptable for typical list sizes
(<100 items). For Revision App, if lists grow large (1000+ items), migrate to FlatList with:
- `keyExtractor`
- `renderItem` memoized with `React.memo`
- `getItemLayout` for fixed-height items

### Image/Icon Optimization
- Single icon set (`MaterialCommunityIcons`) — no mixing icon libraries
- App icon loaded via `require()` (bundled, not network)
- No remote images in current version

---

## Summary: How to Replicate for Revision App

1. **Scaffold**: Same folder structure. Change app name/package in app.json.
2. **Types first**: Define your data models in `src/types/index.ts`.
3. **Storage keys**: Define unique keys in `src/constants/keys.ts`.
4. **Context + Reducer**: Copy the AppContext pattern. Add `isLoaded` guard.
5. **Notifications**: Copy `setupAndroidChannel` + service files. Create channels FIRST.
6. **Theming**: Copy `themes.ts` and `ThemeContext.tsx`. Customize colors.
7. **Navigation**: Copy the Stack + Tab structure. Adjust screens.
8. **Components**: Reuse `ConfirmDialog`, `FAB`, `EmptyState`, `TopAppBar` directly.
9. **Apply bug fixes**: All 14 fixes above are pre-baked into this architecture.

---

*Generated from Todo Bucket v1.0.5 codebase analysis.*
