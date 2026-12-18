# Little Lilac by Akshu

A college planner and study companion with a timetable, attendance, study timer, exams and marks, notes, practice, study rooms, animated buddies, and star rewards.

**Live site:** https://study-buddy-a82e2.web.app

## Features

- College timetable, attendance, holidays, tasks, exams, marks, and weekly study goals
- Buddy picker, reactions, collectible characters, accessories, decor, homes, and item previews
- Stars earned for eligible study work, claimed explicitly, then spent in the Buddy room
- Notes and browser-side text extraction from TXT, Markdown, PDF, DOCX, and PPTX
- Quizzes, skill roadmaps, career resources, optional Gemini explanations, and YouTube suggestions
- Invite-code study rooms with goals, check-ins, and group chat

## Authentication status

The hosted app currently offers email/password signup with email verification, sign-in, and password reset. Google sign-in is disabled after its production callback returned `auth/internal-error`. Email signup and verification still need a complete live-browser check with a real inbox.

## Architecture

The static browser app is built from `web/` with esbuild and deployed from `dist/` to Firebase Hosting. Firebase Authentication manages accounts. Cloud Firestore stores private planners under `studentWorkspaces/{uid}` and study-room data under `sharedRooms/{code}`. Security rules restrict access by ownership or membership. Planner writes use revisions to detect conflicts across devices.

Gemini uses each student's own Google AI Studio key. The key is stored in a private owner-only Firestore document for cross-device sync, loaded into memory for requests, and excluded from planner backups. YouTube uses a restricted public browser key. Firebase web configuration and App Check site keys are public identifiers; never commit service accounts or personal API keys.

## Build and checks

```powershell
npm ci
npm test
npm run test:rules
npm run build
```

The Firestore rule tests require the Firebase emulator. The original Python local server is available via `Start Study Buddy.cmd` or `python server.py`. See [HOSTING.md](HOSTING.md) for operational details.

## Deploy

```powershell
npx firebase-tools deploy --only hosting,firestore:rules --project study-buddy-a82e2
```

Deployment requires access to the Firebase project. Only `dist/` is published. Local credentials belong in ignored `.study-buddy/` or environment files.

## Source map

- `web/app.js`: state and navigation
- `web/planner.js`, `web/learn.js`, `web/partner.js`: student features
- `web/account.js`, `web/firebase-hosted.js`: account and cloud integration
- `web/rewards.js`, `web/wardrobe.js`, `web/room-art.js`: star and buddy systems
- `firestore.rules`: data authorization
- `firebase.json`, `build.mjs`: hosting and build

The project contains fan character artwork; review rights before commercial distribution.
