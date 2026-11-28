# Flow Academic

A fast, responsive academic dashboard for managing custom course schedules, assignments, exams, push reminders, and two-way Google Calendar sync—packaged as an installable Android APK via Capacitor and GitHub Releases.

## Features

- **Unified Semester Overview**: Next major exam/project countdown, weekly workload metrics, priority deadlines queue, and upcoming class schedule.
- **Custom Courses & Deadlines**: Write any custom course name directly when adding deadlines or courses.
- **Semester Calendar**: Interactive Month & Week calendar combining recurring weekly lectures, deadlines, and imported Google Calendar events.
- **Three-Dot Utility Menu (`⋮`)**: Quick access to Google Calendar Sync, Push Alert settings, `.ics` export, and adding custom courses.

## Download Android APK from GitHub Releases

1. Push to `main` or open **Actions → Build & Release APK → Run workflow**.
2. Open your repository's **Releases** page and download **`Flow-Academic.apk`**.
3. Tap the downloaded APK on your Android device to install (enable *Install unknown apps* if prompted).

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

## Build & Verify

```bash
npx --yes tsx --test src/utils/academic.test.ts
npm run lint
VITE_BASE_PATH=./ npm run build
```
