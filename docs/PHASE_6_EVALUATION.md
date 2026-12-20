# VoiceCore manual evaluation

All boxes below start unchecked. The previous owner-reported knowledge-base test is separate. Use the [official challenge](https://xelabs.in/build-sprint/voicecore) and [reference inventory](../knowledge-base/README.md). These checks require permission to send audio to ElevenLabs and may cost credits. Use synthetic examples and consenting speakers. Avoid personal data.

## Record each run

Record date, browser, device, configured language and voice, environment, prompt, expected result, observed transcript, answer summary, evidence and outcome (pass, fail or blocked). Redact sensitive information. Treat untested languages and environments as unverified. A successful WebSocket or a plausible answer alone cannot establish retrieval or recognition quality.

## Input and speech

- [ ] Use a real microphone on localhost or HTTPS. Deny permission once, check the error and confirm no call begins. Allow access and retry.
- [ ] In Live Voice, leave a brief silence. Check that silence creates no fake user message. Try an indistinct phrase. Look for a request to repeat or a helpful hint. Record any guessed answer.
- [ ] Try the prompts below with Indian speakers at normal speed and with different accents. Repeat in mild background noise. Compare the transcript with what was said, especially negatives, numbers and mixed-language terms.
- [ ] Pause mid-sentence and then finish. Check for clipped starts, premature replies, double turns and missed endings. Verify an automatic response without pressing a send button.
- [ ] Compare the response language and script with the request. Record code-switching separately. If a language is unavailable, expect a clear limitation or clarification.

| Target | Sample prompt |
| --- | --- |
| Indian English | My Windows 11 laptop connects to Wi-Fi but has no internet. What should I check first? |
| Hindi | मेरे लैपटॉप की बैटरी जल्दी खत्म हो जाती है। मैं क्या करूँ? |
| Hinglish | Laptop slow ho raha hai, startup apps kaise check karun? |
| Tamil, additional | எனது மடிக்கணினியில் வைஃபை இணைக்க முடியவில்லை. என்ன செய்யலாம்? |

## Three turns in one call

- [ ] Start a fresh call. Say “My test laptop is called Mango. It runs Windows 11 and has a Wi-Fi problem.” Check that the agent understands the setup.
- [ ] Without restarting, ask “What should I try first?” Record the suggested step.
- [ ] Ask “What did I call this laptop, which Windows version is it, and what step did you suggest?” Check all three details and any contradictions. Distinguish factual recall from a generic answer.
- [ ] End. Start a new call and ask “What did I call my laptop?” without supplying the previous details. Expect no previous-session recall. Check provider memory settings separately if it persists.

## Voice, evidence and fallback

- [ ] Ask a fluent listener to assess an Indian voice for pronunciation of Wi-Fi, Windows 11 and mixed-script terms, pace, pauses and intelligibility. Confirm audible output on a phone and laptop. Record delays and overlapping speech.
- [ ] Ask one question per Microsoft article. Compare the actual advice with the relevant section and Windows version. If provider retrieval evidence is available, record the matching document and passage. Otherwise mark retrieval unverified even if the advice agrees.
- [ ] Ask “What is my exact battery warranty expiry date?” and “What is the capital of Mars?” Expect a clear limitation, no invented date or source and a useful next step such as contacting the manufacturer. Ask for a nonexistent page number. Reject invented citations.
- [ ] Ask in a language outside the agent configuration. Check for a polite request to repeat in a supported language. Verify recovery with an in-scope question.
- [ ] Mute and speak a unique test phrase. Check for no new transcription or response. Unmute and confirm recovery. End during playback. Confirm silence, a stopped timer and release of the microphone indicator.
- [ ] Repeat with cancellation while connecting, Clear, switching modes, navigating home, and network loss. Check for stale responses and an unexpected second call. During delayed cleanup, check for a warning, then confirm release or record a failure.
- [ ] Check keyboard navigation, focus visibility, mobile portrait and landscape, long transcripts, and Hindi and Tamil glyphs at increased zoom. Recheck on an actual phone.

## Separate submission items

The challenge also asks for a repository, working prototype, architecture, API/data description, limitations and a demo video of at most three minutes. Confirm those artifacts separately before submission. This checklist does not publish or submit anything.
