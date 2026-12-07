# BJJ Rollbook

BJJ Rollbook is a private, offline-capable Brazilian Jiu-Jitsu training journal. Track time on the mats, review individual rounds, and see which techniques hold up against different training partners.

**Deployment target** · [evankim-cs.github.io/bjj-rollbook](https://evankim-cs.github.io/bjj-rollbook/)

## Features

- **Dashboard** with training totals, a two-session weekly goal, weekly and monthly attendance, a training calendar, and recent sessions.
- **Training journal** with Gi and No-Gi sessions, duration, location, techniques learned and practiced, and session reflections.
- **Rolling tracker** with multiple rounds per session, partner details, guards, passes, escapes, sweep and submission attempts and outcomes, and round notes.
- **Partner profiles and a technique library** with editable profiles, linked rolling history, categorized techniques, private study notes, and optional YouTube links.
- **Analytics** for sweep success by guard, submissions, technique usage, opponent belt and weight comparisons, and improvement notes. Rates use recorded attempts. Unspecified opponent details appear in an Unknown group.
- **Personal backups** with validated JSON import and export. Imports require confirmation before replacing the personal journal.
- **Installable PWA** with a cached production app shell, fonts, images, and chart code. After the first successful online load and service-worker setup, journal entry and analytics work offline. External video links need a connection.

The first visit opens a labeled demo containing fictional training records. **My journal** opens your own journal. Demo records are excluded from personal storage, analytics, and backups.

## Screenshots

Both screenshots show the fictional demo.

| Desktop dashboard | Mobile dashboard |
| --- | --- |
| ![Dark desktop dashboard with training totals, attendance bars, recent sessions, and a calendar](docs/dashboard.webp) | ![Mobile dashboard with compact training cards and bottom navigation](docs/mobile.webp) |

## Technology stack

React, TypeScript, Vite, Tailwind CSS, Chart.js, Lucide, Zod, Vitest, and Workbox through Vite PWA. The application uses browser local storage. No accounts, API keys, or hosted backend are required.

## Local development

Use Node 22.12+ or Node 24 LTS. The CI workflow uses Node 24.

```sh
git clone https://github.com/evankim-cs/bjj-rollbook.git
cd bjj-rollbook
npm ci
npm run dev
```

Open the Vite URL at `/bjj-rollbook/`. Vite serves the development app on port 5173 by default.

```sh
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm test           # Repeatable tests for persistence, validation, and analytics
npm run build      # TypeScript check, production bundle, and service worker
npm run preview    # Serve the built app at /bjj-rollbook/ for production/PWA checks
```

Test installation and offline behavior against the production preview on localhost, or the deployed HTTPS site. Load the dashboard while online, let the service worker take control, then disconnect and reload. A supported browser offers its own install action.

## GitHub Pages deployment

1. Push the implementation branch to GitHub and open a pull request targeting `main`. The workflow runs lint, tests, and the production build for the pull request.
2. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. Merge the pull request into `main`. A push to `main` builds and publishes `dist/`. To deploy again, use **Actions → Deploy to GitHub Pages → Run workflow** on `main`.
4. After deployment succeeds, open the site and reload a bookmarked screen such as the journal. [Published site](https://evankim-cs.github.io/bjj-rollbook/)

Vite builds for `/bjj-rollbook/`. Hash-based navigation keeps all entry URLs on the Pages index document. The manifest and service worker share the repository subpath.

## Asset credits

The hero artwork and app icons were created for this project. [Asset provenance and third-party licenses](public/third-party-notices.txt) ship with the Pages build.

## Data and privacy

Personal records live in the current browser profile and site origin. They do not synchronize between devices. Clearing browser/site data can erase the journal. Download JSON backups from **Settings**, store them privately, and keep journals and partner data out of commits, issue attachments, and Pages artifacts. Backup files contain readable personal data.

Schemas in `src/data/model.ts` validate versioned backups. `src/data/storage.ts` owns the browser storage boundary, `src/data/analytics.ts` calculates statistics from recorded values, and `src/features/` contains the journal workflows. Round entries snapshot partner details so edits to a profile preserve historical analytics.

## Future roadmap

- Add complete English and Korean dictionaries and locale-aware display preferences.
- Add optional Supabase authentication and private cloud backup and synchronization.
- Add private EGB club membership, classes, RSVPs, coach check-ins, attendance reporting, and configurable stripe eligibility.

See the architecture proposal for ownership, permissions, and synchronization details. [Future architecture](docs/future-architecture.md)
