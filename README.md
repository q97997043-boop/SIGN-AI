# SIGN AI 2.0 — Oʻzbek imo-ishora tili platformasi

SIGN AI is a mobile-first, installable (PWA) web platform for two-way communication between spoken Uzbek and
Uzbek Sign Language (Oʻzbek imo-ishora tili, UzSL). The interface is in Uzbek (Latin), with Russian and English
prepared.

> **Honest status.** The whole pipeline works end to end, but **no verified UzSL videos and no trained recognition
> model ship with this repository.** Today, every speech-to-sign request correctly ends with
> "Tarjima mavjud emas" (translation not available), and sign-to-text tracks hands/body/face without recognising
> signs. Real translation starts the moment licensed, expert-verified clips are added through the admin panel and a
> trained model is connected. See [What works / what needs data](#what-works--what-needs-data).

## Quick start

```bash
npm ci                     # also copies MediaPipe WASM into public/mediapipe/wasm
cp .env.example .env.local # optional — every feature has a safe "not configured" state
npm run dev                # http://localhost:3000
```

Camera and microphone require **https** or **localhost**. Node ≥ 20 (tested on 22).

| Script | Purpose |
| --- | --- |
| `npm run dev` · `build` · `start` | Next.js dev / production build / production server |
| `npm run check` | TypeScript + ESLint + Vitest unit/component tests |
| `npm run test:e2e` | Playwright browser tests (run `npm run build` first) |
| `npm run fetch-model [-- holistic]` | Self-host the MediaPipe `.task` model in `public/models/` |

## Deploying to Vercel

The previous deployment served a single static `index.html` (now preserved in `legacy/index.html`).
This version is a Next.js app; `vercel.json` sets `"framework": "nextjs"` so Vercel uses the right build even if the
project was created as a static site.

1. Push this branch to `q97997043-boop/SIGN-AI` and open a pull request — Vercel builds a preview automatically.
2. In Vercel → Project → Settings → General, check **Framework Preset = Next.js** and that **Output Directory** is
   empty (default). Root directory: repository root.
3. Add environment variables (Settings → Environment Variables) as needed — see `.env.example`. Never commit keys.
4. Merge to `main` for the production deployment.

## Environment variables

| Variable | Needed for | Without it |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Admin panel, verified content from DB, contributions, history sync | Site reads `public/data/*.json`; admin shows setup guide + read-only stats |
| `STT_API_URL`, `STT_API_KEY`, `STT_MODEL`, `STT_LANGUAGE` | Server speech-to-text (record / upload audio). Any OpenAI-compatible `/audio/transcriptions` provider that supports Uzbek | Browser speech recognition + typing |
| `ANTHROPIC_API_KEY`, `ASSISTANT_MODEL` | AI answers in the assistant | Deterministic rules, labelled "AI emas" |
| `NEXT_PUBLIC_SIGN_MODEL_URL` | A **trained** TF.js sign model (`model.json` + `labels.json`) | Tracking only; "model ulanmagan" |
| `NEXT_PUBLIC_HAND_MODEL_URL`, `NEXT_PUBLIC_HOLISTIC_MODEL_URL`, `NEXT_PUBLIC_MEDIAPIPE_WASM_URL` | Self-hosting MediaPipe | Google's official model URLs; WASM from `/mediapipe/wasm` |

Secrets (`STT_API_KEY`, `ANTHROPIC_API_KEY`) are only read in server route handlers.

## Database (Supabase)

1. Create a project; run `supabase/schema.sql` in the SQL editor (idempotent).
2. Enable Authentication → Email (magic link).
3. Sign in once at `/admin`, then promote yourself:
   `update profiles set role = 'admin' where email = 'you@example.com';`

Tables: `profiles` (roles: user / contributor / editor / admin), `sources`, `dictionary_entries`, `sign_assets`,
`phrase_templates`, `contributions`, `translation_history`; storage bucket `sign-videos`.
Row Level Security everywhere. The public can read only `verified` rows. Editors can draft. **Only admins can
publish**, and this is enforced by a database trigger as well as the UI. A check constraint makes it impossible to mark an
entry verified without video, expert, date, licence that allows redistribution, attribution, signer consent and
gloss. Approved contributions become **drafts**, never verified entries.

## Pages

`/` Home · `/speech-to-sign` · `/sign-to-text` · `/dictionary` · `/learn` · `/assistant` · `/settings` ·
`/admin` · `/sources` · `/about` · `/privacy` · `/help` · `/history` · `/offline`. (`/translator` redirects to
`/sign-to-text`.)

## What works / what needs data

**Fully functional now (tested):**

- Speech-to-text: browser Web Speech API (uz-UZ / ru-RU / en-US); server STT via recording (explicit consent,
  in-memory only) or audio upload; typing fallback; clear unsupported/denied states.
- Translation pipeline: transcript clean-up with visible corrections → sentence segmentation → rule-based
  sentence-type and name analysis → phrase-template gloss planning with the 5-level fallback
  (phrase video → verified gloss sequence → word clips with a grammar warning → fingerspelling for names → "not
  available") → sequential playback.
- Sign video player: sequential auto-advance, pause/resume, replay current, replay sentence, 0.5/0.75/1×, fullscreen,
  captions + gloss, clickable timeline, next-clip preloading, failed clips skipped and reported.
- Sign-to-text architecture: camera with permission handling, front/back switch, visible active indicator and stop
  button, MediaPipe hand or holistic (hands + pose + face) tracking, pluggable TF.js classifier with per-task
  capability reporting (dactyl / isolated / continuous / sentence kept separate), confidence threshold and "could not
  recognise" state.
- Dictionary with search, categories, status filter, source/licence/attribution on every card; sources page with the
  licence research below; learn section (lessons, dactyl grid, quiz that only runs on verified content); assistant with
  separate verified-dictionary suggestions; settings; consent-based history; admin dashboard; PWA (install,
  offline shell + dictionary metadata, opt-in offline clips, network indicator).

**Requires real data, permissions or a model:**

- **Verified UzSL videos and glosses** — none included; the 52 dictionary rows and 5 phrase templates are drafts
  (no video, no gloss). They must come from licensed sources or consented recordings, reviewed by UzSL experts /
  qualified Deaf contributors.
- **Sign recognition model** — none included. Isolated, continuous and sentence-level recognition each need their
  own trained and evaluated model.
- **Fingerspelling** — works only once all dactyl letter clips are verified.
- **Server STT / AI assistant** — require provider keys.
- **Validation with Deaf and hard-of-hearing users** — not yet done. Do not describe SIGN AI as a validated
  translator before that.
- Russian/English UI strings — architecture ready, translations not written.

## Source research (2026-11-28)

| Source | Finding | Reuse |
| --- | --- | --- |
| imo-ishora.uz (SHAROIT PLYUS association) | 2,000+ signs with videos; "© 2026. Barcha huquqlar himoyalangan"; no licence/API | Permission required — best partnership candidate |
| remu.uz | 5,000+ word video dictionary, avatar translator; "Barcha huquqlar himoyalangan"; no API | Permission required |
| sharoitplus.uz | Site did not load during the check | Unknown |
| handex.uz | No readable content | Unknown |
| github.com/akkomron/uzslr-isolated-dynamic | 50 isolated signs, 10 consented signers, CNN-Transformer, author-reported ~87 % test accuracy, PyTorch weights present; **no LICENSE file** | Permission required — not integrated |

Nothing from these sources was copied, scraped or re-hosted. Details: `/sources` page and `docs/SOURCES.md`.

## Docs

- `docs/ARCHITECTURE.md` — pipeline, data model, integrity rules, model integration
- `docs/SOURCES.md` — licence research and how to add content legally
- `docs/TEST_RESULTS.md` — what was tested and how

## Licence / credits

MediaPipe Tasks Vision and its models © Google, Apache-2.0. Manrope font, SIL OFL 1.1.
No third-party sign-language content is included.
