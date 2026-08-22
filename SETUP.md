# Setup Guide

How to get **Todo Bucket** running locally.

## Prerequisites

- **Node.js** 18 or newer ([download](https://nodejs.org/))
- **npm** (comes with Node.js)
- **Git**
- **Expo Go** app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)) — easiest way to run on a physical device
- Optional, only if you want to run on an emulator/simulator instead of a physical device:
  - **Android Studio** (Android emulator + SDK)
  - **Xcode**, macOS only (iOS simulator)

No backend, database, or API keys are needed — this app is fully local (all data lives in AsyncStorage on the device).

## 1. Clone the repo

```bash
git clone <repo-url>
cd TodoBucket
```

## 2. Install dependencies

```bash
npm install
```

This installs everything listed in `package.json` (Expo SDK 54, React Native 0.81, React Navigation, React Native Reanimated, Victory Native for charts, etc.) — no extra packages need to be installed separately.

## 3. Run the app

```bash
npm start
```

This starts the Expo/Metro bundler and shows a QR code in the terminal.

- **Physical device**: open the **Expo Go** app and scan the QR code (Android: scan directly in Expo Go; iOS: scan with the Camera app, then open in Expo Go).
- **Android emulator**: press `a` in the terminal, or run `npm run android` directly.
- **iOS simulator** (macOS only): press `i` in the terminal, or run `npm run ios` directly.
- **Web browser**: press `w`, or run `npm run web` directly. Some native-only features (e.g. push notifications) won't work on web.

## 4. Optional: type-check

There's no configured lint/test script. To check for TypeScript errors:

```bash
npx tsc --noEmit
```

## Notes

- Notifications (daily reminders, scheduled task reminders, recurring task reminders) require running on a real device or emulator/simulator with notification support — they will not fire correctly in Expo Go on web.
- Data import/export uses `expo-file-system` + `expo-sharing`, which also require a device/emulator (not web).
- Native builds (`.apk`/`.ipa`) are produced via **EAS Build**, configured in `eas.json`. That requires an [Expo account](https://expo.dev) and the `eas-cli` (`npm install -g eas-cli`, then `eas build`) — not needed for local development.

See `PROJECT.md` and `RevisionAppArchitecture.md` for architecture and data model details.
