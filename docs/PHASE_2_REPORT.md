# Phase 2 — Frontend and local demo

Version 0.2.0.

## Implemented

- Responsive two-page interface, self-hosted Manrope and Noto Sans Tamil fallback.
- Animated Canvas orb, Web Audio API microphone preview, session controls and timer.
- Typed local sample interactions with topic-linked follow-up steps for each of three demo languages.
- Transcript, reset, safe text rendering, optional local speech playback and persistence of language preference.
- Permission errors and session cleanup.
- No live provider calls, custom backend, database or React.

## Verification

| Check | Result |
| --- | --- |
| Vite production build | Pass |
| Vitest | 18/18 tests passed |
| Playwright landing navigation and mobile layout | Pass |
| Playwright 3-turn sample dialogue, Tamil switch and persistence | Pass |
| Playwright safe rendering and reset during queued reply | Pass |
| Playwright microphone preview, track release and denied permission | Pass |
| Desktop 1440 px and mobile 390 px visual inspection | Pass |

Browser tests ran against compiled pages on localhost using Chromium 158 with a simulated microphone. The environment's system Chromium was unavailable, so a separate packaged headless Chromium was used. Its single-process mode could not reuse multiple Playwright contexts; all four scenarios were rerun in isolated browser launches successfully. No real physical microphone or installed-voice playback was verified. Unit tests verify sample behavior only.

A canvas intrinsic sizing problem and a missing Tamil font were detected and fixed during visual inspection. The final desktop and mobile views were visually checked.

## Online AI acceptance pending

Connect ElevenLabs and verify the live speech, transcripts, supported languages, knowledge retrieval, contextual memory, provider limits, privacy and error recovery. These features should be described as working only after Phase 3–5 validation.
