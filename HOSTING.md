# Rooms, rewards and connection feedback — 17 December 2026

Accessories use portrait-specific anchor points and SVG art, and animate with the portrait. Homes use distinct architectural scenes in the room and store previews. These remain layered illustrations, not skeletal 3D models.

New positive rewards have `claimed:false` in the existing private planner ledger. The star button opens a claim dialog and displays a dot while rewards are pending. Only claiming adds them to the spendable balance. Legacy entries without a claimed field remain already credited; no existing balances or purchases are rewritten. Purchase entries deduct immediately and never become claimable. Duplicate earning/claiming is guarded by ledger IDs. Stars remain a personal motivation score, not a tamper-proof currency.

Gemini connection feedback persists beside the key field: connecting, connected, or actionable error. The test request has a 30-second timeout and messages for quota, rejected key, unavailable model, network and service errors. Disconnect and account changes invalidate pending connection attempts. Keys remain in per-account tab memory only.

Validation: `npm test` covers real planner/learning/shop handlers, claims, legacy balances, duplicates, previews, and Gemini response handling with mocked provider responses. Browser checks cover task rewards, a completed one-minute timer, individual/all claims, notification dot, reload persistence, fitted art, distinct homes, and simulated Gemini loading/error/success. A real successful Gemini generation requires the user's own working key and remaining free quota.

# Latest character/store revision

The running app now uses generated character portraits only, with new Gwen and Alien X images. Ben/Four Arms generation was blocked by the image service and their previous native toy figures are removed from the picker/store. Existing ownership remains preserved.

Alien X is absent from the guest starter picker, shown in the shop only after sign-in, and costs 60 stars. Purchase handlers reject signed-out use, insufficient stars, and double charges. This is a personal study reward economy, not a financial product or tamper-proof currency.

Store and Inventory both have preview buttons for accessories, decor, homes, and characters. A preview changes only the displayed room, with a visible preview notice and explicit unlock/equip/reset controls. Preview tests confirmed no change to stars or equipped items.

---

# Current update: personal Gemini keys

Hosted Gemini now requires each signed-in user's own Google AI Studio API key. A short connection probe verifies access. The key stays in a private JavaScript closure tied to the current UID; it is cleared on disconnect, sign-out, user switch, or reload. It is never persisted in browser storage, Firestore, backups, or app logs. Requests go directly from that user's browser to Google. The shared Firebase AI Logic path has been removed from the application, and the project-wide Firebase AI Logic API has been disabled after explicit owner approval. Domain attestation remains for Firestore.

There is no shared owner Gemini credential in the published site. Browser memory is accessible to code running on the same page and browser extensions, so this approach does not claim to hide a user's key from their own browser. Each user should use a project without billing and apply API restrictions in Google AI Studio. Client rate controls do not replace Google's quotas.

Password sign-in now has a five-failure / 15-minute browser cooldown that survives reload. This is an additional user-interface guard, not a distributed account lockout: Firebase Authentication enforces its service-side abuse protection. Clearing browser data or switching browsers bypasses only the UI cooldown.

The PDF import cleanup now calls PDFDocumentLoadingTask.destroy() in finally, fixing the reported document.destroy error. Sunny and Akshu are the default chibi names with optional account-specific custom names (24 characters; markup rejected). Their updated fair-complexion plush portraits are used throughout the app. Ben Tennyson, Gwen Tennyson and Four Arms are stylized native Three.js toy sculptures with room reactions, not generated artwork. They are fan representations.

---

# Firebase deployment

Live app: https://study-buddy-a82e2.web.app

The production app uses Firebase Hosting on Spark (billing unlinked), Firebase Authentication, Cloud Firestore, Firebase AI Logic with the Gemini Developer API, App Check with a domain-restricted reCAPTCHA Enterprise key, and YouTube Data API public search. No Python server or service-account key is deployed. The local launcher still serves the local version.

## Build and publish

Run `npm ci`, then `npm run build`. Publish with `npx -y firebase-tools@latest deploy --only hosting,firestore:rules --project study-buddy-a82e2`. Only `dist` is published. Do not copy `.study-buddy`, credentials, the workspace root, or a service-account JSON into `dist`.

`hosting-settings.json` contains public app settings: a public App Check site key and a YouTube browser API key restricted to YouTube Data API and the two exact Firebase hosting domains. These public identifiers cannot authorize a user's private planner. The private local Gemini key is excluded. Keep billing unlinked to retain free-tier behavior; quota exhaustion may make features unavailable.

## Accounts

Email-link sign-in is enabled. First users verify an emailed one-time link and then choose a password. Returning users use email/password. This is an email link, not a typed SMS OTP. Free email delivery limits are shared by the project. Passwords are managed by Firebase Authentication, never stored in Firestore. Users can sign out and use the Firebase reset-email flow. Finish the first real account check in the hosted browser; an agent should not choose the owner's password.

## Data boundaries

`studentWorkspaces/{uid}` is a private planner with a version number. Verified users can read and write only their own UID document. Collection listing is denied. Each save must increment the revision, which detects simultaneous edits. Planner size is capped at 750k. Backup exports contain personal data and should be stored privately.

Rooms have random invite codes. A verified user with a code can join. Members can view only that room's shared title, goal, meeting and display names/check-ins. Only the host can update the shared goal/meeting. Private notes, marks, planner data and account emails are never placed in room documents. Global room listing and arbitrary collections are denied. Check-ins enforce a minimum 20-hour interval. Stars are a personal motivation score; they are not tamper-proof monetary rewards.

App Check is enforced for Firestore and basic AI Logic requests. This adds app attestation; authorization still comes from Firebase Authentication and Security Rules. App Check and browser key restrictions reduce abuse but do not make public client identifiers secret or guarantee an app is vulnerability-free.

## Tutoring and YouTube

The hosted tutor uses six teaching modes, note citations, examples, and understanding checks. Only selected note snippets and recent conversation turns are sent to Gemini on demand. Failure falls back to clearly labelled local help. A free-tier provider may use prompts for product improvement; avoid sensitive personal details.

Video searches send only the topic to YouTube, with India/English preferences, a maximum of three real results, strict SafeSearch, and one-hour session caching. Search titles are metadata, not an assessment of video quality. Quota limits are provider-enforced and shared across the project. No web grounding, paid tools, or billing upgrade is enabled.

Document text extraction runs in the browser for TXT, MD, PDF, DOCX and PPTX. No original files are uploaded. Extracted text is saved only as part of the signed-in planner. Scans still need a transcription. The browser bundle includes PDF.js and fflate from npm.

## Checks completed

- Production build and browser sign-in/picker rendering without console errors.
- Firestore emulator: owner saves succeed; anonymous/unverified/other-user reads and writes fail; collection enumeration fails; revision forgery and unknown fields fail.
- Room tests: valid invite membership and member listing succeed; outsider reads, host takeover, peer edits and duplicate immediate check-ins fail.
- Production: private files return 404, security headers present, anonymous Firestore read denied, private Gemini key absent from published assets.
- YouTube: missing referrer denied, allowed domain receives real video results.
- npm production dependency audit: no known advisories at build time.

Earlier deployment pending: real first-user email verification/password and signed-in end-to-end planner, Gemini and YouTube browser checks. Do not describe those as verified until the user completes authentication.

Latest verification: actual PDF fixture extraction/cleanup passed in Chrome; key-isolation and browser cooldown tests passed; generated character-name markup was rejected; production dependency audit reported no known advisories. Hashed JavaScript entry files and revalidation headers avoid stale app versions after an update.
