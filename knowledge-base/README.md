# Windows support inventory and agent setup

The [registry](../js/sources.js) is the browser allowlist. All seven links are Microsoft Support articles. The first three were previously configured and tested by the owner. The other four are approved reading links awaiting dashboard confirmation. An article being reachable does not establish ingestion, retrieval or support for a particular answer.

| Source ID | Category | Official article | Agent setup |
| --- | --- | --- | --- |
| `wifi` | Wi-Fi | [Fix Wi-Fi connection issues in Windows](https://support.microsoft.com/en-us/windows/experience/connectivity-networking/fix-wi-fi-connection-issues-in-windows) | Owner reported |
| `battery` | Battery | [Battery saving tips for Windows](https://support.microsoft.com/en-us/windows/experience/power-battery/battery-saving-tips-for-windows) | Owner reported |
| `performance` | Performance | [Tips to improve PC performance in Windows](https://support.microsoft.com/en-us/windows/experience/performance-optimization/tips-to-improve-pc-performance-in-windows) | Owner reported |
| `bluetooth` | Bluetooth | [Fix Bluetooth problems in Windows](https://support.microsoft.com/en-us/windows/hardware/bluetooth/fix-bluetooth-problems-in-windows) | Confirm or add |
| `audio` | Audio | [Fix sound or audio problems in Windows](https://support.microsoft.com/en-us/windows/hardware/audio/fix-sound-or-audio-problems-in-windows) | Confirm or add |
| `storage` | Storage | [Free up drive space in Windows](https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/free-up-drive-space-in-windows) | Confirm or add |
| `windows-update` | Windows Update | [Troubleshoot problems updating Windows](https://support.microsoft.com/en-us/windows/deployment/updates-lifecycle/troubleshoot-problems-updating-windows) | Confirm or add |

## Manual ElevenLabs configuration

1. In the intended public agent, verify the first three articles and add any missing URLs from the table as knowledge base documents. Attach them to the agent. Review the extracted text and indexing status, including language and Windows version. Check that the article body was ingested instead of navigation or a consent page.
2. Under Knowledge Base → Retrieval, choose **Every turn** for predictable evaluation or **On demand** if you want the agent to decide. **Prompt only** disables retrieval. Review the [ElevenLabs RAG settings](https://elevenlabs.io/docs/eleven-agents/customization/knowledge-base/rag). Check indexing before the test call.
3. Create a [client tool](https://elevenlabs.io/docs/eleven-agents/customization/tools/client-tools) and attach it to the agent. Use the exact case-sensitive name `suggest_source`. Enable **Wait for response** so the browser can validate the ID before the reply. Use one required string parameter named `source_id` supplied by the model. Restrict it to the seven IDs above where the editor supports an enum. Do not add URL, title, snippet or score parameters.
4. Give the model the ID-to-title mapping above, including only documents attached to this agent. Check delivery of user transcripts, client tool calls and agent responses. Save changes manually only when ready. Use this guidance for the tool description and agent instructions.

> When a configured Microsoft article directly supports an answer, call suggest_source once per relevant article before speaking the answer. Pass only its exact source_id. Wait for the result. Do not describe tool acceptance as retrieval evidence. Never invent links, document names, quotations, page numbers or scores. For unrelated or unsupported requests, skip the tool, explain what you cannot confirm and offer an appropriate next step. Ask a clarifying question if needed. Do not read tool IDs aloud.

Example tool arguments for a Bluetooth question

```json
{"source_id":"bluetooth"}
```

5. Test in the VoiceCore Live Voice workspace. A dashboard-only chat may have no browser implementation for the tool. Compare the browser display to the call details as described in the [evaluation checklist](../docs/PHASE_7_RAG_EVALUATION.md). When more sources are confirmed, update their `configured` flags, this table and the configured-link count assertion in e2e/review.e2e.js. Rebuild. No browser code reads account settings.

## Evidence boundaries

The installed @elevenlabs/client 1.44.0 exposes message events and generic model-supplied metadata through onAgentResponseMetadata. The installed @elevenlabs/types declaration for AgentResponseMetadataEvent contains an event ID and a generic metadata object. Neither establishes a trusted retrieved document or passage. The browser ignores such metadata for citations. No private conversation lookup runs here.

The SDK passes the client tool's parameter object to the registered function. The adapter checks for exactly one field and an exact, case-sensitive ID, deduplicates entries, and returns a fixed acknowledgement or rejection. The UI creates anchors exclusively from the local registry. All transcript content remains plain text.

Suggestions are scoped by event order. Only calls after a valid user transcript and before the next assistant text are accepted. New speech transcripts, interruptions, blank messages, disconnects and session resets discard pending IDs. A late call outside a turn is ignored. The tool callback supplies no reliable answer identifier. If events arrive out of order or an agent speaks a preamble, an association may be missing or ambiguous. Do not use this feature to prove attribution.

Local Demo runs deterministic scripts for all seven topics without fetching the pages. Its sample labels identify the script only. Search matches the local catalog, keywords and translated questions. It never performs a live knowledge query.
