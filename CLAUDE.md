# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Todo Bucket is a React Native (Expo SDK 54) task/productivity app: unscheduled tasks, scheduled tasks with reminders, recurring routines, idea capture, and analytics reports. All data is local-only (AsyncStorage) — no backend, no auth.

Two docs in the repo root already contain deep architectural detail — read them before making non-trivial changes:
- `PROJECT.md` — data models, storage keys, feature list, design tokens.
- `RevisionAppArchitecture.md` — full rationale for every pattern below, plus a numbered list of 14 bug-fix lessons (notification channel timing, past-time scheduling, AsyncStorage overwrite-on-mount, weekday offset, etc.). Check this list before "fixing" something that looks odd — it's often a deliberate fix for a specific prior bug.

## Commands

There is no lint, test, or typecheck script configured (`package.json` only has `start`/`android`/`ios`/`web`). Use `npx tsc --noEmit` to typecheck manually if needed.

```bash
npm start        # expo start (Metro bundler, scan QR or press a/i/w)
npm run android  # expo start --android
npm run ios      # expo start --ios
npm run web      # expo start --web
```

EAS Build is configured (`eas.json`) for producing native binaries; there's no local `npm run build`.

## Architecture

**Provider order in `App.tsx` is load-bearing** — each layer depends on the one outside it:
`GestureHandlerRootView` → `SafeAreaProvider` → `AppProvider` → `ToastProvider` → `ThemeProvider` → `AppContent` (nav). `ThemeProvider` reads `settings.theme` from `AppContext`, so it must stay inside `AppProvider`. Fonts load via `useFonts` and gate the whole tree.

**State**: single `AppContext` (`src/context/AppContext.tsx`) using `useReducer` with a discriminated-union `AppAction`. Screens never `dispatch` directly — they call typed helpers (`addTask`, `updateTask`, `deleteRecurring`, etc.) exposed by `useApp()`.

- `state.isLoaded` starts `false`; on mount, `setupAndroidChannel()` runs *before* `loadAll()` (Android silently drops notifications if a channel doesn't exist yet when scheduled).
- Each state slice (`tasks`, `ideas`, `recurringTasks`, `settings`, `customTags`) has its own persistence `useEffect` that writes to AsyncStorage on change — **every one of these guards on `if (!state.isLoaded) return;`**. Without the guard, the initial empty state would overwrite real stored data on first render. Preserve this guard when adding a new persisted field.
- The `tasks` and `settings` watchers also call `refreshReminder(...)` to keep the daily-reminder notification body in sync.

**Notifications** (`src/services/notifications.ts`, `src/services/recurringNotifications.ts`): daily repeating reminder (fixed identifier so rescheduling replaces it), one-time per-task reminders (skipped if the target time is already in the past), and recurring-task reminders. Recurring "quarterly" has no native trigger, so it's implemented as 4 separate yearly triggers (Apr/Jul/Oct/Jan) with `notificationIds: string[]` — always cancel *all* of them together on edit/delete. Weekly triggers need day-of-week converted: internal model is `0=Sun..6=Sat`, expo-notifications expects `1=Sun..7=Sat` (`+1`). Any `cancelScheduledNotificationAsync` call is wrapped in try/catch since it throws if the notification already fired.

**Theming** (`src/context/ThemeContext.tsx`, `src/constants/themes.ts`): 5 flat token objects (pebble/night/blossom/sage/graphite), each ~40 MD3-style color keys plus `isDark`. Components that use theme colors must build their `StyleSheet` via `useMemo(() => createStyles(colors), [colors])` rather than a module-level `StyleSheet.create` — this is the established pattern across every screen/component, keep it consistent in new ones.

**Navigation** (`src/navigation/`): `RootNavigator` (Stack) wraps `BottomTabNavigator` (6 custom-styled scrollable tabs: Home, Scheduled, Recurring, Report, Completed, Idea) plus a full-page `Settings` route. `navigationRef.ts` provides imperative navigation so the notification-tap handler in `App.tsx` (outside any screen) can jump to Home.

**Storage** (`src/services/storage.ts`): one load/save function pair per entity, keyed by `STORAGE_KEYS` in `src/constants/keys.ts`. `loadSettings` merges onto `DEFAULT_SETTINGS` so new settings fields don't break existing installs — follow that merge pattern for any new settings key. `loadAll()` fires all loads via `Promise.all`.

**Data portability** (`src/services/dataPortability.ts`): exports/imports full state as JSON through `expo-file-system` + `expo-sharing`/`expo-document-picker`. Imported JSON is passed through `validateImport` before being written — never skip validation when touching this path, malformed files must not crash the app.

## Conventions

- Date strings are `"YYYY-MM-DD"`, time strings are `"HH:MM"` (24h), timestamps are full ISO (`new Date().toISOString()`). Construct dates as `new Date(y, m-1, d)` from split components rather than `new Date("YYYY-MM-DD")` to avoid timezone shifts.
- IDs are `randomUUID()` from `expo-crypto`.
- Tag filtering/selection is single-select by design (tap to activate, tap again to clear) — not a multi-select despite the "TagSelector" name.
- Functional components only; no class components.
