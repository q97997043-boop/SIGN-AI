# Test results — 2026-11-28

Environment: Linux, Node 22, Next.js 16.4.6 production build, Google Chrome (headless) via Playwright 1.65
with Chrome's fake camera/microphone devices.

| Check | Result |
| --- | --- |
| `npm ci` | OK, 0 vulnerabilities |
| TypeScript `tsc --noEmit` | 0 errors |
| ESLint (next core-web-vitals + typescript) | 0 errors, 0 warnings |
| Vitest unit + component tests | **101 / 101 passed** (10 files) |
| `next build` | OK — 20 routes (18 static, 2 server API routes) |
| Playwright browser tests | **165 passed, 5 skipped** (skips = tests intentionally run on one viewport only) |

Viewports: 320×640 (narrow), 360×800 (Android), 390×844 (iPhone), 768×1024 (tablet), 1366×900 (desktop).

## Covered by browser tests (each viewport)

- Layout: 13 pages — no element extends past the viewport (element-box check, not just scrollWidth), bottom
  navigation on < 1024 px with ≥ 44 px targets, desktop nav ≥ 1024 px, "Yana" sheet + Escape, skip link first focus.
- Speech → sign, shipped data: STT correction shown, 2 sentences planned, explicit "Tarjima mavjud emas", no video.
- Speech → sign, verified **test fixtures** (synthetic coloured "TEST CLIP" videos, placeholder glosses): expert
  gloss order (Nima → Ism), sequential auto-play to the end, 0.5×/1× speed, replay sentence, timeline seek, broken
  clip skipped and reported.
- STT: no-Web-Speech fallback; simulated browser engine (listening indicator, transcript, permission-denied
  message); server STT with a real fake-microphone `MediaRecorder` recording → mock transcription server → text;
  microphone denied; audio-file upload; `/api/transcribe` exposes no secret.
- Sign → text: fake camera stream goes live with "Kamera faol" indicator, stop releases the stream; camera
  permission denied; capability table shows 4 × "Mavjud emas"; `/translator` redirect.
- Dictionary (draft data and verified fixtures), learn quiz refusal and quiz with fixtures, assistant labelling,
  admin setup guide + stats, settings persistence.
- PWA: manifest/icons valid; service worker caches shell + data; offline reload of `/` and `/dictionary`, offline
  banner, uncached route → offline page, nothing under `/api/` cached, recovery after reconnecting.

## Not verifiable in this environment

- **MediaPipe inference.** The sandbox blocks `storage.googleapis.com`, so the hand/holistic model could not load;
  the test asserts the clear "model failed to load" message instead. Tracking must be checked on a normal network
  (or self-host the model with `npm run fetch-model`).
- **Real Uzbek speech recognition** (browser engine or a real STT provider) and real devices (iOS Safari, Android
  Chrome, PWA install prompt). Recommended before launch.
- **Usability with Deaf and hard-of-hearing users and UzSL experts** — not done.
