# Phase 8 manual validation

These checks are pending. Use a consenting speaker, a test browser profile and non-sensitive examples. Live calls send data to ElevenLabs and may consume credits. Do not include credentials, private transcripts or audio in reports.

Record the date, browser, device, agent version, selected preset, language, expected behavior, actual behavior and result for each check. Use pass, fail, blocked or unverified. Keep provider-quality results separate from SDK simulations.

## Public configuration and live speech

- [ ] Start with both optional voice IDs blank. Restart Vite. Agent Default should be available and both Indian voice choices disabled. Check the original voice still works.
- [ ] Configure one real public voice ID and restart. Only that preset should become available alongside Agent Default. Repeat with both. Confirm each selected voice is permitted on this agent and sounds as intended with an Indian listener.
- [ ] Check the dashboard Voice ID and Language override permissions. Try a denied override on a test agent if available. Verify a helpful error, cleanup and a successful retry using defaults.
- [ ] Start each voice preset with Auto, English, Hindi and Tamil. Confirm the selected voice and language with a real microphone and speakers. Check that Auto follows the agent’s own settings. Record accent, pacing, transcription errors and pronunciation separately.
- [ ] Ask “Bluetooth headphones pair ho gaye, par sound nahi aa raha. Kya check karun?” with Hinglish selected. Check natural code-switching and the agent’s use of the voicecore_language variable. Confirm a subsequent Auto call has no leftover mixed-language request.
- [ ] Try “आवाज़ कैसे जाँचें?” and “ஒலி வரவில்லை, என்ன செய்வது?” Check glyphs, spoken responses and transcript export.
- [ ] During permission, connection, playback, mute and shutdown, verify both Live Voice selectors stay locked. Check they unlock after release. Try a different voice in the next session. Check that Local Demo language switching still works.

## Local history and export

- [ ] Use a new browser profile. End one local and one live conversation without opting in. Reload and verify no history. Test Download transcript independently.
- [ ] Enable saving before starting. Check there is no entry mid-call. Complete both modes with a user turn, then reload. Confirm timestamps, durations, starting preferences, modes, speaker labels and approved links. Check local guide labels and agent suggestions remain distinct.
- [ ] Try cancelling setup, clearing an active conversation, switching modes, revoking opt-in, navigating away and disconnecting unexpectedly. Check no unfinished record is added. Start another session and verify saved transcripts are never replayed.
- [ ] Search by Hindi or Tamil text and open a result during another session. Check that the current transcript, timer and audio are unaffected. Test the keyboard, narrow mobile screens, 200% zoom and a screen reader.
- [ ] Download a saved conversation. Open it with a UTF-8 text editor. Verify speaker labels, scripts, session details and the absence of invented retrieval claims. Delete the test file separately.
- [ ] Check the newest 20 completed sessions remain after 21 saves. Delete one, reload and verify. Cancel Clear all history, then confirm it and check that unrelated site data and preferences remain.
- [ ] In a disposable profile, test blocked storage, quota exhaustion and malformed history. Check that sessions still work, errors are visible and unreadable history can be cleared with confirmation.
- [ ] Verify disabling history leaves previous copies readable and prevents new saves. Confirm that local deletion makes no provider request. Review ElevenLabs retention separately.
