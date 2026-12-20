# Two-day MVP

Frontend: two pages, responsive layout, accessible controls, audio visualization, live transcript, language preference and conversation reset.

AI: managed speech recognition, voice output, LLM, knowledge retrieval, contextual memory and grounded fallback. Verify each supported language individually.

Day 1: build the frontend, configure provider, test the first real conversation.
Day 2: add the knowledge base and language tests, verify failure handling, deployment and demo.

Acceptance: a real browser microphone conversation works on HTTPS, answers reference the configured corpus, three related turns maintain context, unknown questions get honest fallback, and disconnect releases the microphone. No secret API key in browser bundles. The public demo must honestly describe its data, language limitations and provider costs.

This is a portfolio MVP, with production-quality frontend practices. Commercial readiness would require further security, privacy and operational controls.
