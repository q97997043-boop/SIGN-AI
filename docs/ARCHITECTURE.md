# SIGN AI 2.0 — Architecture

## Overview

```
Direction A (priority): spoken Uzbek → UzSL video
 mic ─► STT provider ─► cleanTranscript ─► splitSentences ─► analyzeSentence ─► planTranslation ─► SignPlayer
        (browser|server)   (visible fixes)                     (type, names)     (5-level fallback)   (sequence)

Direction B: UzSL → text/speech
 camera ─► MediaPipe tracker (hands | holistic) ─► HandFrame ─► SignClassifier? ─► smoother ─► text ─► TTS
            all in the browser                                   (none = no recognition)
```

Client: Next.js App Router (static pages), React 19, Tailwind v4. Server: route handlers `/api/transcribe`
and `/api/assistant` (secrets stay server-side). Data: `public/data/*.json` + optional Supabase overlay.

## Data model (`src/lib/dictionary/types.ts`)

`SignEntry`: id, phrase, aliases, **gloss** (expert-written), meaning/context, category, kind
(word | phrase | dactyl), video {url, thumbnail}, signer {name only with consent}, sourceId/sourceUrl,
**license** {name, url, allowsRedistribution, allowsTraining, permissionRef}, attribution, status
(draft | pending | verified | rejected), verifiedBy/At, dateAdded, variants (regional).

`PhraseTemplate`: patterns (normalised Uzbek phrasings) → `glossSequence` (entry ids in **UzSL order**, may differ
from Uzbek word order) and/or `phraseEntryId` (one video of the whole phrase).

`SourceRecord`: researched source with licence finding and reuse status.

### Integrity (`integrity.ts`, mirrored in SQL)

`isVerifiedPublishable(entry)` requires: status verified, video, expert, date, source, licence name, licence allows
redistribution, attribution, signer consent (if signer given), gloss (except dactyl letters). `sanitizeEntry`
downgrades anything else to `pending` at load time; `sanitizeTemplate` downgrades templates whose glosses aren't all
verified. The planner only ever sees sanitised data.

## Translation planner (`src/lib/translate/plan.ts`)

Per sentence:
1. Whole sentence matches a verified template → **1** phrase video, else **2** verified gloss sequence.
   A matching *unverified* template produces a visible warning and falls through.
2. Otherwise greedy longest-span matching (≤ 6 tokens): verified templates, verified phrase entries (**1**),
   verified word entries (**3**, with a "word-by-word, grammar not considered" warning).
3. Unmatched proper-name candidates (capitalised mid-sentence or after "ismim") → **4** fingerspelling, only if every
   letter (digraphs sh/ch/ng/oʻ/gʻ kept together) has a verified dactyl clip; explained to the user.
4. Everything else → **5** "Tarjima mavjud emas". Nothing is ever substituted.

Sentence analysis is rule-based (greeting / question / request / statement) and labelled as such. It does not
generate glosses — glosses only come from expert-authored templates.

## Speech-to-text (`src/lib/stt`)

- Browser: Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`). Chrome may send audio to Google.
- Server: `POST /api/transcribe` (multipart `audio`, ≤ 25 MB, audio MIME only) forwards to an OpenAI-compatible
  `/audio/transcriptions` endpoint configured by `STT_*`. `GET` reports `{configured}` without secrets. Audio is
  never written to disk or logged.
- Recording uses `MediaRecorder` only after an explicit consent checkbox; the blob lives in memory.

## Sign recognition (`src/lib/inference`, `src/lib/mediapipe`)

- `createTracker("hands" | "holistic")` wraps MediaPipe Tasks Vision `HandLandmarker` / `HolisticLandmarker`
  (GPU, CPU fallback) and returns framework-agnostic `HandFrame`s (hands, pose, face).
- `SignClassifier` interface: `info` declares `task` (dactyl | isolated | continuous | sentence), `features`
  (`hand-63` | `holistic-177`), `sequenceLength`, `validated`, optional `evaluation`.
- `createClassifier()` returns the TF.js adapter only when `NEXT_PUBLIC_SIGN_MODEL_URL` is set — **there is no
  demo fallback**. `labels.json`:

```json
{ "format": "layers", "task": "isolated", "features": "holistic-177", "sequenceLength": 32,
  "validated": false, "datasetName": "…", "evaluation": { "metric": "top-1 accuracy", "value": 0.0, "testSet": "…" },
  "labels": [{ "labelId": "…", "text": "…" }] }
```

- Feature layouts (train on exactly these; see `features.ts`): `hand-63` = wrist-relative, palm-scaled 21×xyz;
  `holistic-177` = left hand 63 + right hand 63 + upper-body pose (0–16) 51, shoulder-centred and scaled.
- Candidate model: `akkomron/uzslr-isolated-dynamic` (CNN-Transformer, 32×708 input, 50 classes) — **no licence**;
  integrate only with written permission (export to ONNX/TF.js and add an adapter; its 118-landmark feature set
  differs from ours).

## Player (`src/components/player`)

`playerReducer` is a pure state machine (play/pause/ended/next/prev/seek/replay/error) — unit tested. The component
keeps one visible `<video>` plus a hidden preloader for the next clip, captions (Uzbek + gloss), timeline, rate
0.5/0.75/1 (persisted), fullscreen (with iOS `webkitEnterFullscreen` fallback); failed clips are skipped and reported.

## PWA (`public/sw.js`, `public/manifest.webmanifest`)

Precaches shell routes + `/data/*.json`. Navigations network-first → cache → `/offline`; `/data` network-first;
static assets cache-first. Never caches `/api/*`, non-GET, or media — except clips the user explicitly saves into
`signai-clips-v1` (Settings → offline clips). Registered only in production.

## i18n

`src/i18n/messages.ts`: typed Uzbek keys; `ru`/`en` fall back key-by-key. Navigation, shell and PWA strings use it;
page bodies are still inline Uzbek and should be migrated as translations are written.

## Security & privacy

Permissions-Policy limits camera/mic to self; security headers in `next.config.ts`; RLS on all tables; admin-only
publishing enforced in DB; secrets only in route handlers; local history requires consent; all local data deletable.
