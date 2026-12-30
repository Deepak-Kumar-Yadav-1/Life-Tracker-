# LifeTrack

Premium, offline-first habit and personal productivity tracker for Android and iOS, built with Expo, React Native, TypeScript and SQLite.

## Included in this MVP
- Home dashboard with daily completion overview
- Habits, goals, daily tasks, workouts, homework and notes
- Create, edit, complete and delete records
- Search and status filters
- Dark and light theme toggle
- Persistent local SQLite database (no login or cloud account)

## Requirements
- Node.js LTS
- npm
- Expo Go on a phone for quick preview, or Android Studio / Xcode for native builds

## Run locally
```bash
npm install
npx expo start
```
Scan the QR code with Expo Go. For Android emulator press `a`; for iOS simulator press `i` (macOS with Xcode required).

## Build installable apps
```bash
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android
npx eas-cli@latest build --platform ios
```
An Apple developer account is normally required for App Store distribution and iOS device builds through EAS.

## Offline storage
All records are saved in `lifetrack.db` using SQLite on the device. There is no cloud sync or account login. App uninstall/device loss can remove local data; add an export before uninstalling or changing devices. The backup/export UI is planned for the next iteration.

## Important MVP notes
- Habit completion currently records the item's current completion state; recurring per-day habit history and streak analytics are planned for the next iteration.
- Date is entered as `YYYY-MM-DD` to keep the MVP dependency-light.
- Local notification scheduling and a full backup/restore screen are not yet wired into this first source-code delivery.
