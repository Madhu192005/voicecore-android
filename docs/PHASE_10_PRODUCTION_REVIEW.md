# Phase 10 production readiness review

19 December 2026 · VoiceCore AI · **Conditional**

Local Demo is suitable for a static preview with all three public IDs omitted. Public Live Voice needs an explicit release decision, provider controls and real-device validation. The configured local build includes public IDs. Do not publish that artifact as a demo-only site. This review made no deployments, Git pushes, backend changes or ElevenLabs account changes.

## Scope and checkpoint

The starting tree included uncommitted Phase 8 and 9 work. Before editing, 48 tracked and unignored source files were copied to the sibling folder `checkpoint-before-phase10-20261219-153010/` and checked by hash. The copy excludes private environment files, dependencies, Git metadata and generated outputs. This inventory and the changes below are relative to that copy.

## Findings by severity

| Severity | Finding | Disposition |
| --- | --- | --- |
| Critical | No critical defect or private credential identified in the reviewed scope | Pattern matching and local testing cannot rule out every exposure |
| High | A public agent can be used outside the intended UI and consume credits. Account restrictions were unavailable for inspection | Open release gate. Require an explicit cost and access decision before enabling public calls |
| High | Stopping Local Demo while Web Audio resumed could leave a microphone track and context open until the promise settled | Fixed. The preview owns both before the await. Stop releases them immediately and a late rejection cannot stop a newer preview |
| Medium | Quoted credential fields could be retained in opted-in transcripts and TXT exports | Improved masking on write, read and export. Existing stored bytes require local deletion. Free text remains sensitive |
| Medium | Missing deployment policy and an SDK fallback that fetched executable code from a third-party CDN on some devices | Added static headers and same-origin SDK worklets. Pinned the SDK's existing fallback version locally with its license |
| Medium | An empty agent reply left a timing window open for an unrelated later message | Fixed. Discard the incomplete pair and its suggestions. Ignore unsupported timing fragment types and mode values |
| Medium | The SDK can hold its preliminary microphone stream while the WebSocket handshake is pending | Residual. Pending cleanup remains visible, restart is blocked and a late handle is ended. Reload if release stalls |
| Low | Oversized initial canvas dimensions could cause horizontal overflow on narrow screens during navigation | Fixed both pages and tested before styles and scripts initialize |
| Low | Home link name mismatch, skipped local topic heading level and confusing or repetitive control announcements | Fixed the label spacing, heading hierarchy, action button state and live-region behavior. A late local mic stop no longer clears another mode’s notice |
| Low | Large deferred SDK and conditional resampling downloads | Measured below. Keep the SDK lazy and check slow devices before release |

## Security and privacy

- Inspected transcript insertion, reference cards, history summaries and expanded text, notices and TXT generation. The application builds text nodes with `textContent`. No application HTML-string insertion, dynamic evaluation or agent-controlled navigation was found. Untrusted markup is inert. Export creates a temporary plain-text Blob URL and revokes it after use.
- The sole client tool, `suggest_source`, accepts one own `source_id` field matching one of seven registry entries. Arrays, extra fields, unknown IDs and arbitrary links cannot create navigation. Approved links use fixed HTTPS Microsoft Support URLs with `noopener noreferrer`. Agent text is never turned into a link. Source suggestions expire at the next reply, interruption, invalidation or session boundary. Association follows event order and cannot prove retrieval. Wi-Fi, battery and performance are owner-reported configured articles. Bluetooth, audio, storage and Windows Update remain unconfirmed in the agent.
- Device history requires opt-in before the session and continued consent at completion. Only up to 20 completed sessions are retained. Parsing reconstructs approved fields, checks roles, mode, language, timestamp, duration, sizes and IDs, and reports corrupt or inaccessible storage. Deletion, confirmed clear, consent revocation, quota errors, hostile stored text and UTF-8 downloads have automated coverage. Saved text never enters a new agent context. The language preference is stored separately.
- No application raw audio persistence or external performance telemetry was found. Local microphone preview uses Web Audio. Optional local playback selects local browser voices. Live Voice sends audio and conversation data to ElevenLabs. Device history is readable by the browser profile and same-origin scripts. Clearing local history leaves provider data, individual downloads and the current on-screen session separate. Masking cannot protect spoken information sent to a provider or identify all secrets.
- Scanned Git-visible source, the production output and local Git history including refs and reflogs. Checked available commit messages and 47 distinct blobs across two commits for common vendor key formats, token and password assignments, bearer tokens, private key blocks, credential URLs and long hexadecimal strings. No private credential matches were found. Only `.env.example` appeared among tracked environment files. `.env.local` is ignored. The check excludes private local configuration, remote-only history, provider records and unavailable or deleted objects. This was a pattern scan, without testing any credentials.
- **Public agent ID** — one configured value is present in the current build. **Public voice IDs** — both optional presets are present in the rebuilt frontend. Documentation uses a sample agent identifier. Values are omitted here. Vite disables automatic client environment exposure and defines only the three validated public fields. Format checks do not establish account membership or permission.
- Both full and production-only npm audits returned zero known vulnerabilities. No existing dependencies were upgraded. The direct dependencies have active uses in the SDK, local audio fallback, fonts, Vite, Vitest and Playwright.

## Lifecycle, accessibility and performance

Each live start gets a new attempt and fresh session options. Multiple turns share the existing WebSocket. Cleanup retires callbacks, resets pending references, clears hints and timeouts and ends the SDK handle. Permission probes release tracks. Session timers, scripted replies and speech playback are stopped on exit. Page teardown also cancels canvas animation and disconnects its resize observer. App listeners have page lifetime. Download cleanup uses a one-shot timer. There is no SDK cancellation handle before startup resolves. Real OS-level mic release still needs a physical-device check.

Latency uses monotonic browser timestamps from the final transcript to the first text signal and, separately, speaking-state onset. Only completed pairs contribute. Failed, cancelled and interrupted samples are excluded. Ambiguous or reordered provider events can still limit association. Speaking mode does not measure audible output. Local samples report no AI latency. The session summaries stay in memory.

Chrome checks covered widths 320, 390, 768, 1024 and 1440 CSS pixels, visible keyboard focus, headings, links, voice controls, multilingual text, history and TXT export. A separate axe-core 4.14.1 scan used WCAG 2.0/2.1 A and AA tags plus best practices. After fixes it reported zero violations on the landing page, initial workspace, expanded Tamil history and Live Voice setup. The latter two states also fit 320 px. Contrast checks are limited to what the engine could evaluate. Physical devices and screen readers remain manual checks.

| Production asset | Raw kB | Gzip kB |
| --- | ---: | ---: |
| Assistant page JS | 48.68 | 17.20 |
| Shared visualization JS | 4.15 | 2.00 |
| Shared CSS | 25.15 | 8.80 |
| Deferred ElevenLabs web chunk | 639.71 | 169.37 |
| Input and output worklets combined | 8.35 | 2.89 |
| Conditional resampling worklet | 2016.43 | 1459.03 |

Vite sizes are decimal kB. Worklet gzip sizes were calculated locally with Node zlib. The SDK chunk still triggers Vite's 500 kB warning. The fallback previously came from a CDN. It increases static output size but is fetched only when the SDK requires resampling support. No SDK or audio worklet download was observed before live start. Local Manrope and Noto Sans Devanagari and Tamil loaded successfully. A cold local Chrome run at 1280 px recorded layout-shift sums excluding recent input of about 0.00008 on home and 0.00048 in the workspace through font readiness plus 500 ms. These are short lab observations. No field performance claims are made.

## Automated verification

| Check | Evidence |
| --- | --- |
| Pre-change baseline | 73 Vitest and 20 Playwright tests passed. Vite built both pages |
| Final `npm test` | 76 passed, 0 failed across eight files |
| Final `npm run test:e2e` | 23 passed, 0 failed, 0 skipped in Chrome with fake media and intercepted provider sockets |
| Final `npm run build` | Vite 8.4.4 generated both pages and hashed assets. SDK size warning remains |
| `npm audit` and `npm audit --omit=dev` | Zero known vulnerabilities in each scan |
| Installation and blank environment | In an isolated copy selected with Git-style ignore matching, `npm ci` and production build succeeded. At 320 px Local Demo answered, Live Voice displayed setup required and start was disabled |
| Browser diagnostics | No console or page errors in the instrumented page, lifecycle and audio fallback scenarios after fixes |
| `node scripts/score-evaluation.mjs` | Zero completed, 20 excluded. No AI pass rate available |

The three new unit regressions failed on their original behaviors. Browser checks exposed a policy conflict with Vite's inlined font, resolved by permitting data URLs for fonts. A separate run compared newly configured voice IDs against an older build and failed. Rebuilding synchronized both public presets. Another run caught intermittent overflow on mobile navigation. With CSS and JS withheld at 320 px, initial canvas widths produced 468 px and 428 px documents. The default canvas fits before the existing responsive sizing takes over. The original tests remain unchanged.

For reproduction, use Node compatible with `package.json` (review host Node 26.15, npm 11.21.3 on Windows), install with `npm ci`, configure the public fields and follow the [README test instructions](../README.md). Run the build before Playwright after every configuration change. Set `VOICECORE_CHROMIUM_PATH` to an installed Chrome executable if bundled Chromium is unavailable. Use a dummy public agent value for intercepted tests when no real ID is available. Do not release a test artifact. Automated media cannot establish voice quality, speech recognition, real network performance, account settings or retrieval quality.

## Static host verification

The [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json) uses Vite, `npm run build`, the `dist` output and a header rule for all paths. There is no catch-all rewrite. The fields used were checked against the corresponding published schema properties locally. The full third-party draft-04 schema failed its own meta-validation in an unrelated function trigger property. No Vercel-side validation was performed.

- Production preview applies the same headers. Browser tests exercised `/`, `/index.html`, `/assistant.html`, hashed asset paths and SDK audio modules. CSP restricts scripts to the same origin with WebAssembly compilation for the resampler, blocks frames, objects and base changes, and limits outbound connections to self and the current ElevenLabs WebSocket endpoint. No inline scripts, general JavaScript evaluation or external script CDN are allowed. Reassess CSP before changing transport, provider region or SDK.
- [Microphone policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/microphone) permits the current origin and still requires a secure context and browser permission. Unused camera, location, payment and USB capabilities are disabled. HSTS, no-referrer, nosniff and frame denial are set. Actual HTTPS behavior requires checking the selected host.
- The project-root [upload exclusions](https://vercel.com/docs/deployments/vercel-ignore) allow only build inputs. Keep private configuration out of Git, the public directory and the upload. Checkpoint folders, dependencies, test artifacts, output and Vercel state are excluded. Only expose the built static site. The local preview and isolated upload simulation do not establish the remote project's configuration.

## Public agent release gate

These are owner actions. Leave Live Voice disabled in hosted builds until the owner accepts the residual public access risk.

1. Decide whether a public agent is appropriate. In ElevenLabs Security, [allowlist only approved hostnames](https://elevenlabs.io/docs/eleven-agents/customization/authentication). Avoid shared wildcard preview domains. Verify both approved and unapproved origins. An origin check cannot authenticate a person or reliably stop non-browser clients. Frontend controls, hidden buttons and CSP cannot enforce spending or server-side rate limits. A private signed-URL model would require separately approved trusted infrastructure.
2. Set a conservative [maximum conversation duration](https://elevenlabs.io/docs/eleven-agents/customization/conversation-flow). Review [plan concurrency and optional burst pricing](https://elevenlabs.io/docs/help-center/product/eleven-agents/how-many-eleven-agents-requests-can-i-make-and-can-i-increase-it), any agent limits available in the dashboard and [billing settings](https://elevenlabs.io/docs/overview/administration/billing). Review overage exposure, agree a budget and assign someone to monitor [credit usage](https://elevenlabs.io/docs/help-center/account/general/how-can-i-see-information-about-credit-usage-for-my-account) and [agent alerts](https://elevenlabs.io/docs/eleven-agents/operate/alerts). Operational alerts are not a spending cap. Have an owner ready to restrict the agent at the provider if usage spikes. Removing a frontend ID cannot invalidate existing copies.
3. Review [audio saving](https://elevenlabs.io/docs/eleven-agents/customization/privacy/audio-saving) and [conversation retention](https://elevenlabs.io/docs/eleven-agents/customization/privacy/retention) separately. Agree who can access recordings and transcripts and how to handle deletion requests. Verify the user notice against actual settings.
4. Validate real language and voice override permissions, the prompt variable, approved knowledge documents and optional client tool using the README. Check both presets, Indian English, Hindi, mixed Hinglish and Tamil. Evaluate unsupported questions, incorrect claims, interruptions, noise, memory and reference relevance using [Phase 7](PHASE_7_RAG_EVALUATION.md), [Phase 8](PHASE_8_VALIDATION.md) and [Phase 9](PHASE_9_AI_EVALUATION.md). Preserve evidence without sensitive transcripts.
5. On an authorized HTTPS origin, verify response headers, microphone prompting, mute, cancel during startup, dropped network, repeated sessions, backgrounding, tab exit and the OS microphone indicator. Check real audio output and echo, mobile Safari and Android Chrome, a second desktop engine, keyboard navigation, zoom and a screen reader. Recheck deletion, export and private browsing. Record browser, device, build and observations.

## Files changed relative to checkpoint

- App and styling — `index.html`, `assistant.html`, `css/style.css`, `js/assistant.js`, `js/library.js`, `js/visualizer.js`, `js/voice.js`, `js/history.js`, `js/metrics.js`
- Build and deployment — `package.json`, `package-lock.json`, `public/libsamplerate-license.txt`, `vite.config.js`, `vercel.json`, `.vercelignore`, `.gitignore`
- Regression tests — `tests/phase10.test.js`, `e2e/phase10.e2e.js`
- Documentation — `README.md`, `docs/PHASE_10_PRODUCTION_REVIEW.md`
