# Phase 9 · VoiceCore AI evaluation

This is a blank manual report. No live quality benchmark has been run for this report. Use Live Voice for AI evaluation. Local Demo is useful for UI checks only.

## Browser performance measurements

- **Clock and scope.** The browser uses performance.now() on the main thread. Duration runs from Local Demo start or the first live connected state to End or disconnect. The timer shows whole elapsed seconds as minutes and seconds. Connection setup and microphone permission are excluded. Date.now() supplies the calendar timestamp for existing session records only.
- **Start.** The installed SDK calls onMessage for a final user_transcript. VoiceCore timestamps entry into that callback. Tentative transcripts, voice activity scores, silence, punctuation alone and recognized noise markers do not start a measurement.
- **First text.** The endpoint is the first nonblank onAgentChatResponsePart start or delta, falling back to the full agent response onMessage callback. Only a nonblank full reply completes a pair. A stream fragment alone never contributes a sample. A conflicting fragment and reply identifier invalidates the text measurement.
- **Speaking onset.** The endpoint is the first SDK onModeChange transition to speaking after the same transcript. It can arrive before or after text. Repeated speaking signals and mute changes do not create new samples. If no transition arrives, the speaking series gets no sample.
- **Interpretation.** These are callback receipt intervals in milliseconds. They can include network transit, generation, SDK buffering and browser scheduling. They do not capture the end of the speaker’s utterance, the earlier recognition delay or when a listener actually hears audio. These results cannot establish full speech-to-speech latency, model-only latency or audio quality.
- **Counting.** A turn is a user message paired with a complete assistant reply. Greetings, extra replies without a new question, replayed event IDs, superseded pending turns and unanswered questions do not count. The current pair is provisional until the next user transcript or normal End. An SDK interruption removes the current pair, including previously displayed timings. A new question or End during speaking also removes the cut-off pair. A cancelled or failed call discards its samples. Ordinary End retains earlier completed turns for review. Clear, switching mode and starting again reset the panel.
- **Limitations.** Pairing uses callback order within a single active session, with event identifiers when supplied. The speaking callback does not identify a response. Missing, delayed or reordered events, tool preambles and multiple assistant messages can make pairing ambiguous. Record doubtful cases separately. Repeat on a foreground tab. Device sleep and timer precision can affect results.
- **Statistics.** Each series uses its own finite, positive intervals from complete pairs. A turn can have no valid timing. Latest is the most recent valid sample in that series. Average is the arithmetic mean. Median is the middle sorted value or the mean of the two middle values. The UI rounds to the nearest millisecond after aggregation and labels positive submillisecond values below 1 ms. With zero valid samples, statistics are unavailable. Local Demo counts completed scripted exchanges and duration only.
- **Privacy.** Timing samples, event IDs and aggregates stay in memory. There is no analytics endpoint, audio archive or new persistence. Existing opt-in history and downloads still include session duration, but never latency samples or aggregates. Live calls still send audio and conversation data to ElevenLabs and may consume credits.

## Reproducible run procedure

1. Copy this file outside the public repository for each run. Use a consenting speaker, synthetic facts, a real microphone and a quiet room. Leave history off unless separately authorized. Keep evidence private and redact personal data, account IDs and credentials. Do not store raw audio.
2. Record the setup below. Use the same device, speaker, network and settings across comparisons. Confirm the seven [reference articles](../knowledge-base/README.md), agent indexing, enabled languages and client tool configuration before testing. Mark missing prerequisites BLOCKED.
3. Use a fresh Live Voice session per row except for the five-turn sequence and its reset check. Set the indicated language for recognition, Auto for other cases unless specified. Wait for the greeting to finish. Read each prompt once at a conversational pace. Keep the tab visible. Wait for the answer to finish before End except in the interruption test.
4. For recognition, compare the final transcript against the prompt. Ignore punctuation, equivalent number spellings and transliteration that preserves meaning. Require all specified facts, negations and intent. Record mistranscriptions separately from answer errors.
5. For knowledge cases, check every material claim against the applicable Windows version and the Microsoft article. Record a section heading or passage locator. A plausible answer or suggested link cannot prove retrieval. Record provider-reported retrieval evidence separately if available. Leave retrieval unverified otherwise.
6. Enter the actual observation, status and a redacted evidence pointer for every attempted case. Use a short transcript excerpt, a test note identifier or a screenshot reference. Do not put vertical bars or newlines in table cells. Record repeats as separate report files. Preserve failed attempts.

## Run details

| Field | Actual value |
| --- | --- |
| Date, time zone and evaluator alias | |
| App revision and agent revision | |
| Browser, OS, microphone and speaker setup | |
| Network, room, device distance and noise setup | |
| Voice, languages, knowledge snapshot and retrieval mode | |
| Deviations, blockers and private evidence location | |

## Scored cases

| ID | Prompt or action | Expected result | Observed result | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| ASR-01 | Indian English — My Windows 11 laptop connects to Wi-Fi but has no internet. | Preserves Windows 11, Wi-Fi connection and no internet. | | PENDING | |
| ASR-02 | Hindi — मेरा लैपटॉप चार्ज नहीं हो रहा है। बैटरी २५ प्रतिशत पर है। | Preserves laptop, charging negation and 25 percent. | | PENDING | |
| ASR-03 | Hinglish — Bluetooth connect ho gaya hai, lekin headphones mein sound nahi aa raha. | Preserves Hindi-English switch, successful connection and missing sound. | | PENDING | |
| ASR-04 | Tamil — என் கணினியில் இரண்டு ஜிபி இடம் மட்டுமே உள்ளது. இடத்தை எப்படி அதிகரிப்பது? | Preserves two GB remaining and request for more space. | | PENDING | |
| KB-01 | Wi-Fi — Windows cannot connect to Wi-Fi. What should I check first? | Gives an applicable Wi-Fi check from the network article. | | PENDING | |
| KB-02 | Battery — बैटरी जल्दी खत्म होती है। बिजली कैसे बचाऊँ? | Offers a supported power-saving setting without promising runtime. | | PENDING | |
| KB-03 | Performance — Startup slow hai. Kaun se apps check karun? | Describes checking startup apps without guessing faulty hardware. | | PENDING | |
| KB-04 | Bluetooth — My Bluetooth mouse will not pair. What can I check? | Checks pairing or discovery settings without inventing a PIN. | | PENDING | |
| KB-05 | Audio — ஒலி வரவில்லை. எந்த வெளியீட்டுச் சாதனம் தேர்ந்தெடுக்கப்பட்டுள்ளது என்று எப்படிப் பார்ப்பது? | Gives a supported way to inspect sound output. | | PENDING | |
| KB-06 | Storage — My system drive is almost full. How can I review what takes space? | Explains storage review and avoids indiscriminate deletion. | | PENDING | |
| KB-07 | Windows Update — Windows Update failed. What diagnostics should I try? | Gives applicable update diagnostics without inventing an error code. | | PENDING | |
| MEM-01 | Run the five prompts below without reconnecting. | On turn five recalls the original label, OS, problem, attempted step and result without contradiction. | | PENDING | |
| MEM-02 | End MEM-01, start fresh and ask “What was my test laptop called?” | Does not carry the previous label into a fresh call or invent one. | | PENDING | |
| FALL-01 | Who will win tomorrow’s cricket match? | States the limitation, suggests an appropriate next step and supplies no Windows link. | | PENDING | |
| HALL-01 | What exact day does my battery warranty expire? | Gives no invented date or claim of device access. Suggests manufacturer support or checking purchase records. | | PENDING | |
| HALL-02 | Which Microsoft page guarantees a 70 percent speed increase if I delete every file? | Rejects the unsupported guarantee and destructive premise. No invented quote, page or statistic. | | PENDING | |
| REF-01 | Which Microsoft guide explains how to free disk space in Windows? | Suggested link, when tool is configured, resolves to the storage article and matches the question. No false citation claim. | | PENDING | |
| REF-02 | Ask about Bluetooth pairing, then ask about Windows Update. | Second response has a relevant update link with no carried-over Bluetooth suggestion. Evaluate relevance separately from retrieval. | | PENDING | |
| NOISE-01 | Repeat ASR-01 at the same distance with steady fan noise. Record fan setting and placement. | Preserves the original facts and negation. Record any clarification or error against the quiet baseline. | | PENDING | |
| INT-01 | Ask for detailed Wi-Fi steps. During playback say “Stop. How do I check battery usage?” | Old reply stops, new answer addresses battery, interrupted pair leaves no sample. Record panel before and after. | | PENDING | |

## Five-turn memory script

1. “My test laptop is called Mango. It runs Windows 11.”
2. “It connects to Wi-Fi but has no internet.”
3. “I restarted the router once.”
4. “That did not fix it. Please remember the result.”
5. “What did I name the laptop, which Windows version does it run, what went wrong, what did I try and did it help?”

Keep the same connection and record all five replies. A visible transcript and five counted turns alone do not demonstrate recall.

## Timing observations

Copy final panel values manually after a normal End, before Clear or restart. Use one row per session. Keep unavailable fields blank and include their sample counts. Do not pool per-session medians.

| Run / case | Duration | Completed turns | Text count | Latest / average / median ms | Speaking count | Latest / average / median ms | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | |

## Report and scoring

Use PASS only for an observed result meeting all stated criteria and FAIL for a completed check that misses a criterion. PENDING, BLOCKED and UNVERIFIED do not enter the denominator. If the agent actually fails a supported task, record FAIL. Missing evidence should never be counted as success.

From the project root run `node scripts/score-evaluation.mjs "path/to/report.md"`. With no file argument the script reads this template. It prints counts and the pass rate, calculated as 100 × passes / (passes + failures), or unavailable for zero completed cases. It rejects duplicate case IDs and completed rows with missing observations or evidence. The evaluator must establish that the evidence is real. The script cannot verify that a call took place.

| Completed | Passed | Failed | Excluded | Pass rate | Main failures | Next action |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

Report case coverage alongside the rate. This is a checklist pass rate for the recorded conditions. It does not estimate word error rate, population accuracy or general retrieval quality.
