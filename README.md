# Flow Academic

A fast, responsive academic dashboard for managing custom course schedules, assignments, exams, push reminders, and two-way Google Calendar sync.

## Features

- **Unified Semester Overview**: Next major exam/project countdown, weekly workload metrics, priority deadlines queue, and upcoming class schedule.
- **Custom Courses & Deadlines**: Write any custom course name directly when adding deadlines or courses—no pre-generated clutter.
- **Semester Calendar**: Interactive Month & Week calendar combining recurring weekly lectures, deadlines, and imported Google Calendar events.
- **Three-Dot Utility Menu (`⋮`)**: Keeps the main workspace clean with quick access to Google Calendar Sync, Push Alert settings, `.ics` export, and adding custom courses.

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

## Verification & Build

```bash
npx --yes tsx --test src/utils/academic.test.ts
npm run lint
VITE_BASE_PATH=./ npm run build
```

## GitHub Release & Optional Pages Hosting

- **Automatic Final Release (`Build & Release`)**: Every push to `main` (or clicking **Actions → Build & Release → Run workflow**) runs unit tests, type checks, builds a portable `./` production bundle, and publishes `flow-academic-dist.zip` directly under your repository's **Releases** tab (`v1.0.0` by default, or any tag you specify).
- **Optional Live Site (`Deploy to GitHub Pages`)**: Runs only when you trigger it manually via **Actions → Deploy to GitHub Pages → Run workflow** (requires a Public repository on free GitHub plans with **Settings → Pages → Source: GitHub Actions**).
