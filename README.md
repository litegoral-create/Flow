# Flow Academic

A fast, responsive academic dashboard for managing course schedules, assignments, exams, push reminders, and two-way Google Calendar sync.

## Features

- **Unified Semester Overview**: Next major exam/project countdown, weekly workload metrics, priority deadlines queue, and upcoming class schedule.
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

## GitHub Actions Build, Releases & Pages

This repository includes two workflows under `.github/workflows/`:

1. **Build & Release (`build-and-release.yml`)**:
   - Open your GitHub repository -> **Actions** -> **Build & Release** -> click **Run workflow** to trigger a build manually.
   - Optionally enter a version tag (e.g. `v1.0.0`) or push a git tag (`git tag v1.0.0 && git push origin v1.0.0`) to automatically create a GitHub Release with `flow-academic-dist.zip` attached.
2. **Deploy to GitHub Pages (`deploy-pages.yml`)**:
   - In GitHub repository **Settings -> Pages**, set **Source** to **GitHub Actions**.
   - Pushes to `main` (or clicking **Run workflow** under **Actions -> Deploy to GitHub Pages**) automatically build and publish the site.
   - For Google Calendar sign-in on GitHub Pages, add `<your-username>.github.io` to **Authorized domains** in Firebase Authentication.
