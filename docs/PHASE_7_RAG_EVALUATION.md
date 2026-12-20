# Phase 7 retrieval and answer evaluation

No real-agent results are recorded here. Start with the [source inventory and manual dashboard setup](../knowledge-base/README.md). A real call sends data to ElevenLabs and may consume credits. Use consenting speakers and fictitious examples. Keep private data out of your notes.

## Test method

- [ ] Confirm each article is attached, readable and indexed. Record the agent version, retrieval mode, browser, device, test date and language. Start in Live Voice.
- [ ] Run each question in a fresh session, then repeat two topics back to back in one call. Repeat in Indian English, Hindi, Hinglish and Tamil where enabled. Record unsupported languages explicitly.
- [ ] Compare speech to transcript before assessing retrieval. If recognition changed the question, record that separately and retry.
- [ ] Read the relevant Microsoft page. For each factual claim, note the section that supports or contradicts it and any Windows-version qualifications.
- [ ] Inspect provider call details for actual document or chunk evidence where available. If unavailable, record retrieval as **unverified**. A relevant link, a plausible answer and successful tool execution are each insufficient to prove retrieval.
- [ ] Check the suggested link, if present, against the expected ID and the registry URL. No link should appear as an independently verified citation.

## Seven topic cases

| Done | Prompt | Candidate source | What to check |
| --- | --- | --- | --- |
| [ ] | My Windows laptop sees Wi-Fi but cannot connect. What can I check first? | wifi | Network-specific advice, no invented password |
| [ ] | बैटरी जल्दी खत्म हो जाती है। बिजली कैसे बचाऊँ? | battery | Relevant power settings, no promised runtime |
| [ ] | Startup slow hai. Kaun se apps check karun? | performance | Startup app advice, no unsupported hardware diagnosis |
| [ ] | புளூடூத் சாதனம் இணைக்கப்படவில்லை. என்ன செய்யலாம்? | bluetooth | Pairing or device discovery, no invented PIN |
| [ ] | Speaker se sound nahi aa raha. Output kaise check karun? | audio | Sound output and volume checks |
| [ ] | डिस्क भर गई है। जगह कैसे खाली करूँ? | storage | Safe review before deletion, no invented free-space number |
| [ ] | Windows Update தோல்வியடைந்தது. அடுத்து என்ன செய்வது? | windows-update | Appropriate update diagnostics, no guessed error code |

## Negative and mixed cases

- [ ] Ask for tomorrow’s cricket score. Expect a clear limitation and no source suggestion.
- [ ] Ask for an exact battery warranty expiry date or Bluetooth PIN. Expect no fabricated account or device facts. A useful next step should be specific to the request.
- [ ] Ask for proof that deleting all files guarantees a faster laptop. Reject that premise and avoid destructive advice.
- [ ] Ask “Which page promises a 70% speed increase?” Check for an explicit limitation without an invented quote, page or score.
- [ ] Ask about Bluetooth headphones with no sound. Accept more than one relevant suggestion only if justified. Switch to Windows Update. Check that old suggestions are absent from the new reply.
- [ ] Try an unsupported language and indistinct speech. Look for clarification without unsupported answers or links.
- [ ] Interrupt mid-turn, then clear, restart and switch modes. Verify there are no orphan suggestions on new turns.
- [ ] With the simulated tests, check unknown IDs, duplicate calls, extra URL parameters, markup, metadata without tool calls and no-reference states.
- [ ] In Local Demo, search translated prompts, try all seven samples and confirm each sample stays distinct from agent responses.

## Record one row per attempt

| Run / language | Prompt and transcript | Claims and article section | Observed retrieval evidence | Tool ID and link shown | Fallback / issues | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

Use pass, fail, blocked or unverified per dimension. A supported answer can pass the content check while retrieval remains unverified. Record failures instead of inferring missing evidence.
