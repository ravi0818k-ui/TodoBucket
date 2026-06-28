# Todo Bucket — Project Documentation

## Overview

**Todo Bucket** is a React Native (Expo) mobile productivity app for managing tasks, scheduling reminders, tracking recurring routines, capturing quick ideas, and reviewing productivity reports. It uses local-only storage (AsyncStorage) with no cloud dependency — privacy-first by design.

- **Package name**: `com.mytodobucket.app`
- **Version**: 1.0.5 (versionCode 6)
- **Platform**: Android & iOS (Expo managed workflow)
- **Architecture**: New Architecture enabled (`newArchEnabled: true`)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native 0.81.5 via Expo SDK 54 |
| Language | TypeScript (strict mode) |
| Navigation | React Navigation v7 (Stack + Bottom Tabs) |
| Storage | @react-native-async-storage/async-storage |
| Notifications | expo-notifications |
| Animations | react-native-reanimated 4.x, LayoutAnimation |
| Gestures | react-native-gesture-handler |
| Charts | victory-native |
| Fonts | Inter (400/500/600), Manrope (700/800) via expo-google-fonts |
| Icons | @expo/vector-icons (MaterialCommunityIcons) |
| ID Generation | expo-crypto (randomUUID) |
| File Operations | expo-file-system, expo-document-picker, expo-sharing |
| Date Picker | @react-native-community/datetimepicker |

---

## Project Structure

```
TodoBucket/
├── App.tsx                    # Root component: font loading, providers, navigation container
├── index.ts                   # Expo entry point (registerRootComponent)
├── app.json                   # Expo configuration
├── package.json
├── tsconfig.json
├── eas.json                   # EAS Build configuration
├── assets/                    # App icons, splash screen
└── src/
    ├── types/index.ts         # TypeScript interfaces & types
    ├── constants/
    │   ├── keys.ts            # AsyncStorage keys & notification identifiers
    │   ├── tags.ts            # Default tag names & color mapping (legacy)
    │   ├── theme.ts           # Design tokens: colors, typography, radius, spacing, shadows
    │   └── themes.ts          # Multi-theme system (5 themes: pebble, night, blossom, sage, graphite)
    ├── context/
    │   ├── AppContext.tsx      # Global state: useReducer + AsyncStorage persistence
    │   ├── ThemeContext.tsx    # Theme provider (derives colors from settings)
    │   └── ToastContext.tsx    # Toast notification overlay
    ├── hooks/                  # (currently empty, reserved)
    ├── navigation/
    │   ├── RootNavigator.tsx   # Stack: MainTabs + Settings
    │   ├── BottomTabNavigator.tsx  # 6-tab bottom nav with custom scrollable tab bar
    │   └── navigationRef.ts   # Imperative navigation (for notification deep-links)
    ├── screens/
    │   ├── HomeScreen.tsx      # Unscheduled tasks: sort, search, filter by tag/priority
    │   ├── ScheduledScreen.tsx # Scheduled tasks: list view + calendar view
    │   ├── RecurringScreen.tsx # Recurring routines (daily/weekly/monthly/quarterly/yearly)
    │   ├── ReportScreen.tsx    # Analytics: donut chart, weekly bar chart, monthly metrics
    │   ├── CompletedScreen.tsx # Completed archive with undo-complete
    │   ├── IdeaScreen.tsx      # Quick idea capture (convert to task later)
    │   └── SettingsScreen.tsx  # Settings: theme, notifications, tags, data portability
    ├── components/
    │   ├── TopAppBar.tsx       # Shared header with menu/settings actions
    │   ├── TaskCard.tsx        # Task item card (actions: check, edit, delete, schedule)
    │   ├── IdeaCard.tsx        # Idea item card (actions: make todo, delete)
    │   ├── FAB.tsx             # Floating action button
    │   ├── EmptyState.tsx      # Empty list placeholder
    │   ├── ConfirmDialog.tsx   # Reusable confirmation modal
    │   ├── TaskFormModal.tsx   # Add/Edit/Schedule task modal
    │   ├── RecurringFormModal.tsx  # Add/Edit recurring task modal
    │   ├── PrioritySelector.tsx   # Priority level picker (1–5)
    │   └── TagSelector.tsx     # Tag multi-select chips
    └── services/
        ├── storage.ts          # AsyncStorage CRUD: tasks, ideas, recurring, settings, tags
        ├── notifications.ts    # Daily reminder + per-task notifications
        ├── recurringNotifications.ts  # Recurring task notification scheduling
        └── dataPortability.ts  # JSON export/import via file system + sharing
```

---

## Data Models

### Task
```typescript
interface Task {
  id: string;                  // UUID
  title: string;
  description?: string;
  priority?: 1 | 2 | 3 | 4 | 5;
  status: 'unscheduled' | 'scheduled' | 'completed';
  scheduledDate?: string;      // "YYYY-MM-DD"
  scheduledTime?: string;      // "HH:MM" 24h
  tags?: string[];             // tag names
  notificationId?: string;     // expo-notifications ID
  createdAt: string;           // ISO timestamp
  completedAt?: string;        // ISO timestamp
}
```

### Idea
```typescript
interface Idea {
  id: string;
  title: string;
  description?: string;
  imageUri?: string;
  createdAt: string;
}
```

### RecurringTask
```typescript
interface RecurringTask {
  id: string;
  title: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  time: string;               // "HH:MM" 24h
  dayOfWeek?: number;         // 0=Sun..6=Sat (weekly)
  dayOfMonth?: number;        // 1–31 (monthly/quarterly/yearly)
  month?: number;             // 1–12 (yearly)
  notificationIds: string[];  // multiple for quarterly (4 notifications)
  createdAt: string;
}
```

### CustomTag
```typescript
interface CustomTag {
  id: string;
  name: string;
  color: string;              // hex color
}
```

### AppSettings
```typescript
interface AppSettings {
  notificationEnabled: boolean;
  notificationTime?: string;  // "HH:MM" 24h
  theme?: string;             // ThemeName
}
```

---

## State Management

Uses **React Context + useReducer** pattern in `AppContext.tsx`:

- Single `AppState` holds: tasks, ideas, recurringTasks, customTags, settings, isLoaded
- `AppAction` discriminated union covers all mutations
- Side effects (AsyncStorage persistence, notification refresh) handled via `useEffect` watchers
- Provider exposes typed helper functions (addTask, updateTask, deleteTask, etc.)
- Load sequence: `loadAll()` → dispatch `LOAD_ALL` → set `isLoaded: true`

---

## Navigation Architecture

```
RootNavigator (Stack)
├── MainTabs (BottomTabNavigator)
│   ├── Home           — Unscheduled tasks ("The Bucket")
│   ├── Scheduled      — Planned tasks with calendar
│   ├── Recurring      — Repeating routines
│   ├── Report         — Analytics & charts
│   ├── Completed      — Done archive
│   └── Idea           — Idea capture
└── Settings           — Full-page settings (presented as card)
```

Custom bottom tab bar: scrollable, themed, with pill-style active indicator.

---

## Theming System

5 built-in themes with full Material Design 3 token set:

| Theme | Mode | Primary |
|-------|------|---------|
| Pebble | Light | #005bbf (Blue) |
| Night | Dark | #adc7ff (Blue) |
| Blossom | Light | #9c254d (Rose) |
| Sage | Light | #006e23 (Green) |
| Graphite | Dark | #c4c8c6 (Gray) |

Each theme defines ~40+ color tokens (surface, onSurface, containers, outlines, etc.).
Priority colors adapt to light/dark mode.
Theme switching is instantaneous (context re-render, no restart needed).

---

## Notification System

### Daily Reminder
- Scheduled via `expo-notifications` repeating daily trigger
- Configurable time in Settings
- Body dynamically counts today's scheduled tasks

### Per-Task Reminders
- One-time notification at scheduled date+time
- Automatically cancelled on task completion or deletion
- Channel: `todo_bucket_task_reminder`

### Recurring Reminders
- Maps recurring frequency to expo-notifications triggers
- Quarterly: 4 separate notifications (Apr, Jul, Oct, Jan — India quarters)
- Cancelled when recurring task is deleted/edited

### Android Channels
- `todo_bucket_daily_reminder` — Daily summary
- `todo_bucket_task_reminder` — Per-task alerts

---

## Key Features

1. **Task Lifecycle**: Unscheduled → Scheduled (with date/time) → Completed
2. **Priority System**: 5 levels (P1=Urgent to P5=Low), color-coded chips
3. **Custom Tags**: User-defined with color picker, reorderable, used for filtering
4. **Search & Sort**: Real-time search by title/description, sort by date or priority filter
5. **Calendar View**: Month grid with task dots, tap date to see tasks
6. **Recurring Routines**: Daily/Weekly/Monthly/Quarterly/Yearly with notification scheduling
7. **Idea Capture**: Lightweight capture → one-tap convert to task
8. **Reports**: Efficiency donut, weekly bar chart, monthly stats (focus peak, streak, avg daily)
9. **Data Portability**: Export/Import JSON backup via device sharing
10. **Dark Mode + Themes**: 5 themes, toggle in settings, all colors derived from theme tokens
11. **Toast Notifications**: In-app animated banner with optional undo action
12. **Deep Link from Notification**: Tapping notification navigates to Home tab

---

## AsyncStorage Keys

| Key | Data |
|-----|------|
| `todo_bucket_tasks` | Task[] |
| `todo_bucket_ideas` | Idea[] |
| `todo_bucket_recurring` | RecurringTask[] |
| `todo_bucket_settings` | AppSettings |
| `todo_bucket_tags` | CustomTag[] |

---

## Design Tokens (Default — Pebble Theme)

- **Font Headline**: Manrope 800 ExtraBold / 700 Bold
- **Font Body**: Inter 400 / 500 / 600
- **Border Radius**: xs=4, sm=8, md=12, lg=16, xl=20, xxl=24, full=9999
- **Spacing**: xs=4, sm=8, md=16, lg=24, xl=32, xxl=48
- **Shadows**: ambient (elevation 4), card (elevation 2), fab (elevation 8)

---

## Scripts

```bash
npm start        # expo start
npm run android  # expo start --android
npm run ios      # expo start --ios
npm run web      # expo start --web
```

---

## Build & Deploy

- Uses **EAS Build** (eas.json present)
- Project ID: `ba8b19a7-daa1-4eae-9a84-982fa4cd0bae`
- Android package: `com.mytodobucket.app`
- Required permissions: POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED, VIBRATE

---

## Default Tags

| Name | Color |
|------|-------|
| Study | #3b82f6 |
| YouTube | #ef4444 |
| Personal | #8b5cf6 |
| Job | #f59e0b |
| Grocery | #22c55e |

---

## Architecture Notes

- **No external backend** — all data local to device
- **No authentication** — single-user app
- **Functional components only** — no class components
- **Memoized styles** — `useMemo(() => createStyles(colors), [colors])` pattern for theme-reactive StyleSheets
- **Gesture handling** — GestureHandlerRootView wraps entire app
- **Safe area** — SafeAreaProvider + useSafeAreaInsets for edge-to-edge support
- **Notification response** — handled at App root level, navigates to Home on tap
