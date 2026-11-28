# Flow Academic

A fast, responsive academic dashboard for managing course schedules, assignments, exams, push reminders, and two-way Google Calendar sync.

## Features

- **Unified Semester Overview**: Next major exam/project countdown, weekly workload metrics, priority deadlines queue, and today/tomorrow class schedule.
- **Assignments & Deadlines**: Search, filter by course/type/status, sort by due date, priority, or grade weight, and track completion.
- **Semester Calendar**: Interactive Month & Week calendar combining recurring weekly lectures, deadlines, and imported Google Calendar events, plus `.ics` export.
- **Push Notifications**: Browser Web Notifications + in-app alert banners with customizable lead times for upcoming exams and major projects.
- **Google Calendar Integration**: Client-side Firebase Auth with Google Calendar API (`calendar.events`, `calendar.calendarlist.readonly`), in-memory token caching, and explicit confirmation dialogs before pushing or deleting events.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Verification

```bash
npx --yes tsx --test src/utils/academic.test.ts
npm run lint
npm run build
```

## GitHub Release / Deployment

1. Run `npm run build` to produce the static production bundle in `dist/`.
2. Deploy `dist/` to GitHub Pages, Vercel, Netlify, or Cloud Run.
3. For Google Calendar sync on a custom domain, add your deployment domain to **Authorized domains** in Firebase Authentication and your Google Cloud OAuth consent screen.
