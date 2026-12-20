# VoiceCore AI

A two-day portfolio MVP with no custom backend. A responsive HTML, CSS and vanilla JavaScript assistant workspace with two modes. Local Demo is the default. Live Voice uses the [ElevenLabs JavaScript SDK](https://elevenlabs.io/docs/eleven-agents/libraries/java-script) via a public agent and WebSocket.

## Problem and features

Windows troubleshooting instructions are spread across long articles. People who prefer speaking, switch between languages or need hands-free support can struggle to find the next step. VoiceCore explores this problem for the [XE Labs VoiceCore challenge](https://xelabs.in/build-sprint/voicecore).

- Try scripted Local Demo questions across seven Windows support topics or speak with a configured ElevenLabs agent.
- Read multilingual transcripts, browse approved Microsoft references and inspect session timing.
- Choose language and voice preferences, optionally save completed sessions and download UTF-8 transcripts.

**Stack** — HTML, CSS, vanilla JavaScript, Vite, Web Audio, Canvas, Manrope, Noto Sans, the ElevenLabs client SDK, Vitest and Playwright. The [architecture diagram](#architecture-and-data) shows where audio and conversation data go. See [local setup](#run-locally) and [GitHub Pages deployment](#github-pages-deployment).

## Phase 10 production review

**Conditional for public use.** The [production review](docs/PHASE_10_PRODUCTION_REVIEW.md) records the security findings, baseline and regression tests, measured bundle sizes and release checklist. No deployment or provider account changes were made. Keep the hosted build demo-only unless the owner explicitly approves Live Voice after reviewing access, cost and data retention.

The local history opt-in stores readable text in this browser profile. Deletion affects browser history only. Downloaded TXT files and ElevenLabs records are separate copies. Never type or speak secrets. The app masks some credential patterns during saving and export, but private details can still appear in free text or reach the provider during a call.

## Phase 9 session performance and AI evaluation

Open **Session performance** below the conversation. Both modes show elapsed session time and completed user/reply pairs. Local Demo has a scripted delay, so AI latency is unavailable there.

Live Voice shows the latest valid interval, arithmetic mean, median and sample count for each of two browser events. Both start when the SDK delivers a final user transcript.

- **First text** ends at the first nonblank streamed text fragment, or the full assistant response when no fragment is available.
- **Speaking onset** ends at the first SDK transition to speaking for that turn. This signal can precede text or be absent.

The clock is `performance.now()`. An unanswered or interrupted turn is excluded. A full assistant message is required before a sample appears. Interrupting playback can remove a provisional pair. Normal End freezes the panel until the next session or Clear. Cancelled or failed calls contribute no latency samples. These are browser callback intervals and cannot establish end-to-end speech latency.

There is no external telemetry. Timing data stays in memory, separate from transcript storage. Existing opt-in history and TXT downloads retain duration only, with no latency measurements or aggregates.

### Manual report

Copy the [Phase 9 evaluation report](docs/PHASE_9_AI_EVALUATION.md) outside the repository. It includes measurement definitions, 20 unrun cases, expected results, a five-turn script and fields for actual observations, status and evidence. Use consenting speakers and Live Voice for the manual checks. Keep evidence private.

```sh
node scripts/score-evaluation.mjs "path/to/filled-report.md"
```

The local scorer counts only documented PASS and FAIL rows. With no file argument it checks the original blank template and reports no pass rate. Automated tests exercise controlled timestamps and intercepted SDK callbacks. They do not measure provider speed, speech accuracy or knowledge retrieval quality.

## Phase 8 voice and language preferences

In **Live Voice**, choose a voice and language before starting. These choices reset on reload and remain locked during permission, connection, conversation and teardown. The separate Local Demo language control continues to switch scripted responses during a session.

In the project-level `.env.local` beside package.json, keep the existing public agent ID and optionally fill in these entries with public voice IDs copied from your ElevenLabs library. Leave either entry blank to disable that choice.

```dotenv
VITE_ELEVENLABS_INDIAN_MALE_VOICE_ID=
VITE_ELEVENLABS_INDIAN_FEMALE_VOICE_ID=
```

Restart Vite after editing. Rebuild for preview. The frontend accepts 20 ASCII letters or digits per voice ID. This format check cannot confirm voice ownership, availability, accent, gender or language support. Choose and test appropriate voices yourself. Agent Default sends no voice override.

1. Confirm that the intended agent has access to each chosen voice and a multilingual model suitable for the target languages. Configure supported languages and first messages as needed.
2. In the agent’s Security settings, permit **Voice ID** and **Language** overrides if using those options. Leave unrelated overrides disabled. The SDK sends `overrides.tts.voiceId` and, for explicit languages, `overrides.agent.language` at session start. A denied override can prevent connection. Try Agent Default and Auto if that happens. See [ElevenLabs overrides](https://elevenlabs.io/docs/eleven-agents/customization/personalization/overrides).
3. Auto leaves language selection to the agent. English, Hindi and Tamil use `en`, `hi` and `ta`. Hinglish is a mixed Hindi-English request with no language-code override. The workspace supplies the [dynamic variable](https://elevenlabs.io/docs/eleven-agents/customization/personalization/dynamic-variables) `voicecore_language` on each call. To honor it, include guidance like the following in the agent prompt and use Auto as a test placeholder.

> The user’s language preference is {{voicecore_language}}. For Auto, follow the configured language behavior. For Hinglish, allow natural Hindi-English code-switching. If you cannot handle a requested language, explain the limitation and offer a supported alternative.

These controls request behavior. They do not verify real speech quality. Use the [Phase 8 manual checklist](docs/PHASE_8_VALIDATION.md).

### Device history and downloads

- Saving starts off. Check **Save completed conversations on this device** before a new conversation to persist the choice for this browser and origin. Disabling saving cancels consent for the current session and leaves saved copies available for deletion.
- The latest 20 sessions with a user turn are saved after a normal End or agent completion. Live sessions also require successful SDK cleanup. Clear, mode changes during a session, page exits, errors, cancelled connections and incomplete demo replies do not create records.
- The browser stores the start time, elapsed seconds, starting language preference, mode, speaker text, validated source IDs and a local record ID. The app stores no microphone audio or SDK configuration. Free text may contain sensitive data. Local sample links are related reading. Agent-suggested references remain unverified. History never enters live session options or prompts.
- Search **Conversation history**, expand a result, download a UTF-8 TXT copy or delete a session. **Clear all history** asks for confirmation and affects only this app’s history on the current origin. The current transcript can also be downloaded without opting in. Downloads remain on disk after deletion.
- Storage may be blocked, full or cleared by the browser. Invalid rows are skipped. When history is damaged, download any readable copies and confirm clearing history to resume saving. The validator limits a record to 2,000 messages and 32,000 characters per message. Save or export can fail for oversized records.

### Privacy and security limits

Local history is plaintext in localStorage. Other users of the browser profile and scripts running on this origin can access it. Local validation and redaction of common key patterns cannot detect all secrets in free text. Never dictate or paste secrets. Downloads may also be accessible to others. Live Voice separately sends audio and conversation data to ElevenLabs. Local deletion does not affect provider retention, persistent memory or downloaded files.

Public IDs are visible to visitors. Only the designated public ID variables are exposed through Vite. A frontend cannot protect private API keys or enforce access controls against a modified client. Review allowed origins, account limits, usage costs and retention before sharing.

## Phase 7 Windows support library

Open **Browse support topics** in the workspace. Search Wi-Fi, Battery, Performance, Bluetooth, Audio, Storage or Windows Update by article title, translated question or keyword. The search runs locally. Opening an article visits Microsoft Support.

- **Local Demo** offers seven scripted topics and two follow-ups per topic in English, Hindi, Tamil and Hinglish. Choose **Try sample** on a card. The sample guide label identifies a script.
- **Live Voice** shows example questions to speak. The first three articles were previously configured by the owner. The other four still need dashboard confirmation. The UI reads static setup flags from [js/sources.js](js/sources.js).
- **Agent-suggested references** appear only when the agent invokes the optional client tool with a recognized ID during the user turn. The app deduplicates suggestions, omits unknown references and displays a no-reference state when appropriate. Agent text is rendered as plain text with URL tokens filtered. Link destinations always come from the registry.

### Configure and check retrieval

Follow the [source table and dashboard steps](knowledge-base/README.md) to attach the seven articles, inspect ingestion, choose a retrieval mode and register the client tool **suggest_source** with one required string **source_id**. Enable **Wait for response** and instruct the agent to call the tool before answering only when the document supports the answer. Without this tool, voice calls can continue without suggested links.

The installed SDK exposes generic response metadata without a documented, trusted per-answer retrieval record. Tool calls are associated with the next assistant text by event order and can be missed or ambiguous during interruptions or split responses. Neither a tool call nor a registry match proves retrieval. Actual retrieval and answer generation happen in ElevenLabs. See the [RAG evaluation checklist](docs/PHASE_7_RAG_EVALUATION.md).

## Challenge coverage

The [XE Labs VoiceCore challenge](https://xelabs.in/build-sprint/voicecore) sets nine mandatory requirements. Live Voice is the challenge path. Local Demo is a scripted alternative. The interface is in English. Hindi, Hinglish and Indian English are the primary speech targets. Tamil is additional. Local Demo and Live Voice have separate language controls.

| Requirement | Implementation and evidence | Outstanding validation |
| --- | --- | --- |
| Browser microphone | Browser permission check, SDK capture and teardown tested with synthetic tracks | Actual device and browser permissions |
| Automatic speech turns | Provider controls turn boundaries. The UI consumes SDK voice activity, transcript and playback events | Real pause timing and noise handling |
| Speech recognition | Renders Unicode transcripts from the public agent | Indian English, Hindi and Hinglish accuracy |
| Model responses | Displays agent replies with no local answer substitution | Confirm configured LLM and quality of actual answers |
| Knowledge Q&A | Owner reports a configured URL knowledge base and manual testing | Validate retrieval against individual passages |
| Text transcript | Safe text nodes, mixed scripts, screen reader log and scrollable history tested in Chrome | Physical phone and assistive technology |
| Indian voice output | SDK output and playback states tested with synthetic PCM | Listen to the actual selected voice |
| Three-turn memory | Three simulated exchanges share one connection. A new call passes no prior conversation | Check semantic recall in the agent and reset across calls |
| Unknown answers | Local samples decline unsupported prompts. Live replies come from the provider | Test the agent’s refusal, useful next step and citation behavior |

See the [manual evaluation checklist](docs/PHASE_6_EVALUATION.md) for prompts and evidence criteria. Simulated events demonstrate integration only. They do not establish speech quality, model behavior or retrieval.

### Architecture and data

```text
Local Demo ── typed question ── js/demo.js ── scripted text
           └─ optional local mic ── Web Audio ── canvas
Live Voice ── js/voice.js ── ElevenLabs SDK ⇄ public agent
                                          ├─ speech detection and recognition
                                          ├─ configured model and knowledge base
                                          └─ voice synthesis
SDK events ── js/assistant.js ── transcript, status and audio visualization
```

Vite bundles the vanilla frontend, Manrope and the Noto Sans Devanagari and Tamil subsets locally. Web Audio and Canvas drive the visualization. No uploaded dataset is stored in this repository. Public Microsoft articles are listed below. AI coding assistance was used for implementation, tests and documentation.

## Run locally

Use Node.js 22.12+ and run these commands at the repository root beside package.json.

```sh
npm ci
npm run dev
```

Open the Vite localhost URL and select **Try the demo**. Local Demo works without configuration. Type a question or pick a suggestion. English, Hindi, Tamil and Hinglish replies are scripted samples. **Test microphone** visualizes local audio without sending it to ElevenLabs. **Read last reply** uses a matching installed local voice when available.

## Set up Live Voice

1. Configure a voice agent in ElevenLabs for public access. Copy its public agent ID. Check any origin restrictions for the address you use.
2. In the directory containing package.json, copy .env.example to .env.local if that file does not already exist. In PowerShell use `Copy-Item .env.example .env.local` only for a new file.
3. Edit the line below in .env.local. Replace the example with the complete public ID.

   ```dotenv
   VITE_ELEVENLABS_AGENT_ID=agent_yourPublicIdHere
   ```

4. Restart `npm run dev` after edits. For root preview, rebuild with `npm run build`. GitHub Pages has a separate build and configuration below. An empty or malformed ID disables live start and shows setup instructions. A valid-looking ID still needs a reachable public agent.

### Agent settings to verify manually

- Confirm the public agent uses a conversational model, automatic turn detection, an appropriate Indian voice, and the languages you intend to demonstrate. Confirm which of the seven articles are attached and indexed. The frontend does not configure these settings.
- Check the [ElevenLabs client events](https://elevenlabs.io/docs/eleven-agents/customization/events/client-events) for user transcripts, agent responses, audio and optional voice activity scores. A score of 0.6 or above triggers a visual hint only. Silence and unclear-input hints are client timers, independent of the provider’s turn decisions.
- Review the agent instructions against this fallback policy. Answer support questions only when supported by the configured material. Ask for clarification when speech is unclear. If information is missing, say so and suggest an appropriate document or manufacturer contact. Never invent diagnoses, source references or account details. Use a supported language and ask before switching if a request cannot be handled.
- Check that persistent memory is disabled if each call should be independent. End drops the active session and its timers. The last transcript stays visible until Clear, a new call, a mode change or navigation. It is never passed into the next call by this frontend.

The ID is visible in the frontend bundle. Keep .env.local out of Git. Never enter a private API key in the frontend. Private agents require server-side authentication and are outside this phase.

**Live Voice sends audio and conversation data to ElevenLabs and may consume credits.** Avoid sensitive data. Clearing the on-screen transcript does not delete provider records. Switching modes ends the current session and clears the screen.

## Knowledge base and manual evidence

The project owner reported manually testing the initial three articles. All seven Microsoft URLs returned HTTP 200 with matching article titles during Phase 7. This verifies link availability only. The review did not access account settings or run a real call. Speech, per-answer retrieval and response quality still need independent evaluation. Local Demo recognizes its suggested questions and a limited set of short aliases. It can decline other phrasings.

## Manual checks still needed

1. Use localhost or HTTPS with a working microphone and speakers. Open **Try the demo → Live Voice** and review the notice.
2. Click **Start Live Voice**, allow microphone access and check for **Connected to ElevenLabs** and a running timer.
3. Say a short question. Check the user and agent transcripts, audible reply, Listening and Speaking indicators, and orb response.
4. Select **Mute**, speak and verify no new speech is transmitted. **Unmute** and try another question.
5. Select **End conversation**. Check that the timer stops and the browser releases the microphone. Repeat with **Clear**, a mode switch and navigation home.
6. Block microphone permission and retry to check the error. Restore permission and reconnect. If connection fails, check network access and the agent ID and public access settings.

The adapter releases its permission-check stream immediately. The SDK manages the conversation microphone. If cancelled during SDK startup, the adapter ignores late events and ends the session as soon as the SDK returns it. Connection setup times out after 30 seconds following permission. The SDK has no abort handle during the handshake. The app shows a cleanup notice and prevents another live start while waiting for release. Reload if the microphone stays active.

On a real device, also check a Wi-Fi question and two follow-ups, a battery question, a performance question and one unrelated question. Compare answers with the original articles. Record the date, browser, language, expected and actual results separately from the automated run. Verify mobile playback and microphone indicators on a physical phone.

## Automated checks

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Stop any preview server on port 4173 first. Playwright starts Vite preview against the last build. Set VOICECORE_CHROMIUM_PATH to an installed Chrome or Chromium executable if needed. For manual preview run `npm run preview`.

Unit tests cover the local demo, settings and simulated live lifecycle. Browser tests use fake microphone input and intercept the live WebSocket. SDK scenarios skip when Live Voice is disabled. To run them without an agent, use a dummy value such as `agent_mock123` for the build, then restore your configuration and rebuild. To check the setup message, build with a blank ID and rerun the browser tests.

Phase 8 tests cover public voice validation, override serialization, session isolation, consent, storage errors, deletion and UTF-8 downloads. The Phase 7 tests cover all seven topics across four sample languages, registry validation, search, client tool events, duplicate and invalid suggestions, no-reference states and stale session handling. The browser suite covers desktop and mobile viewport widths, internal links, focus, mode-specific notices and references, safe text rendering, simulated permission errors, connection failure, delayed startup, disconnects and cleanup. Browser tests exercise the installed SDK with fake media. A simulated pagehide checks teardown. They cannot validate live audio quality or external retrieval.

### Phase 11 local verification

All 99 existing checks and two new Pages regressions passed locally on Windows using Node 26.15 and Chrome. The CI workflow targets Node 24. GitHub-hosted execution and public deployment remain unverified.

| Check | Result |
| --- | --- |
| Vitest | 76 passed |
| Playwright | 25 passed, including a blank Pages build and an intercepted SDK call under the project path |
| Root and Pages production builds | Both passed. A clean install without local environment files also passed the unit tests and Pages build |
| Pages resources | 17 HTML and CSS asset references resolved. Both pages, navigation, reload, worklets and resampling passed the browser checks without console errors |
| Workflow and credentials | actionlint 1.7.12 passed. Local scans found no private credential patterns in either build. The blank Pages build contained none of the configured local IDs |

Vite still warns about the deferred SDK chunk of about 640 kB before gzip. The manual evaluation template has 20 pending cases, zero completed and no pass rate. Real speech, voices, provider retrieval, account restrictions and mobile audio behavior still need validation.

## GitHub Pages deployment

The repository is [Madhu192005/voice-core](https://github.com/Madhu192005/voice-core). The default branch is `main`. No hosted release has been verified. Do not use the root build for project Pages.

### Test the release locally

Use Node.js 24 to match CI. Run `npm ci` first. The regular development server, root build and browser suite use `/`. Run the [automated checks](#automated-checks) before switching the output directory to Pages mode.

```sh
npm run build:pages
npm run preview:pages
```

Visit the preview server's local address with the path `/voice-core/`. Follow **Try the demo**, refresh `/voice-core/assistant.html`, submit a Local Demo question, and go Home. Check that the browser loads scripts, styles, fonts and icons beneath the project path. Both builds write to `dist/`. Run `npm run build` again before the regular Playwright suite.

The Pages mode in `vite.config.js` sets the [Vite base path](https://vite.dev/guide/static-deploy#github-pages) to `/voice-core/` and ignores dotenv files, including `.env.local`. Only explicit process environment values for the three public IDs affect this mode. With them unset, Live Voice explains setup and Local Demo stays available. A repository rename or a switch to a custom domain served at the root requires reviewing the base and path tests.

### Publish when approved

1. In the existing repository, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**. Use the [custom workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) already in this repository. Check **Settings → Actions → General** if repository or organization policies restrict official actions.
2. For a demo-only release, leave the following variables unset, including any inherited organization values. For approved public live access, use **Settings → Secrets and variables → Actions → Variables → New repository variable**. Add public identifiers only, one per [Actions variable](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables).

   | Variable | Use |
   | --- | --- |
   | `VITE_ELEVENLABS_AGENT_ID` | Public agent for Live Voice |
   | `VITE_ELEVENLABS_INDIAN_MALE_VOICE_ID` | Optional public Indian Male preset |
   | `VITE_ELEVENLABS_INDIAN_FEMALE_VOICE_ID` | Optional public Indian Female preset |

3. Review the [release precautions](#pages-security-and-privacy) before enabling any public agent. Push the reviewed changes to `main` only when ready to publish. The workflow runs automatically on that push. To rebuild after changing variables, select **Actions → Deploy VoiceCore to GitHub Pages → Run workflow → main → Run workflow**. Other branches cannot deploy through this workflow.
4. Inspect the build and deployment jobs. After success, open the address from the **github-pages** environment, confirm HTTPS, and repeat the navigation, refresh and microphone checks above on the real host. Verify the browser console and network requests before sharing the link.

The [workflow](.github/workflows/deploy.yml) serializes releases, uses pinned official actions, installs with `npm ci`, runs Vitest and builds the two HTML entries with Node 24. The build job has read access to contents and Pages. Only `dist/` is uploaded. The deployment job has Pages write and OIDC token permissions. Playwright runs separately during local review.

### Pages security and privacy

- Vercel-specific response headers and upload rules do not apply to GitHub Pages. The Pages build embeds a document CSP and no-referrer policy in both HTML files. It permits same-origin audio processors, WebAssembly resampling and the current ElevenLabs WebSocket. It cannot set [frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) by meta tag. Do not assume custom frame denial, Permissions Policy, HSTS or nosniff headers from `vercel.json` are present. The root preview retains the previous header checks. Real microphone use needs HTTPS and user permission.
- [Browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) is shared by origin. Other projects under different paths on the same Pages hostname can read or modify saved transcripts and the opt-in flag. Leave history off on shared or untrusted origins. Use an isolated origin if that risk is unacceptable.
- Every value in the built JavaScript is public. Never use API credentials as variables. Before enabling calls, [allowlist](https://elevenlabs.io/docs/eleven-agents/customization/authentication) the exact verified Pages hostname in ElevenLabs Security, without a path. This covers the entire hostname. Review recording, retention, usage monitoring, billing and call limits in the [release checklist](docs/PHASE_10_PRODUCTION_REVIEW.md#public-agent-release-gate). Other clients can reuse a public ID and consume credits. Browser checks and hostname restrictions cannot guarantee authentication, rate limits or spending protection.
