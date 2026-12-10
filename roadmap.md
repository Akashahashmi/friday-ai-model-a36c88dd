# FRIDAY completion

- [ ] Separate assistant chat formatting and speech text; preserve original messages.
- [ ] Guard speech cancellation, fallback, and stale replies.
- [ ] Test formatting, playback lifecycle, and desktop/mobile display; report audible limitations.

- [x] Fix the remaining system-monitor hydration mismatch.
- [x] Run the existing tests and verify chat, website links, clock, and layout in the browser.

# Live knowledge update

- [x] Inspect the current chat contract: external reply and Gnani-named speech services remain unchanged; their server source is unavailable.
- [ ] Connect a real web-search service. Blocked: Firecrawl connection was declined.
- [ ] Add selective live search and clickable sources without replacing the current model or voice. Blocked: search connection required.
- [ ] Test recent AI developments, current software versions, and ordinary conversation with genuine results. Blocked: live search is not connected or implemented.

# Live weather, news, and web search

- [x] Inspect the uploaded requirements, local routes, chat provider, voice hooks, and available backend source.
- [ ] Connect Open-Meteo current conditions and today's forecast, using browser location only after a weather request and city follow-up when unavailable.
- [ ] Add genuine general, India, and technology headlines through a free RSS source, including publisher, available publication time, and article link.
- [ ] Deliver weather and news replies through the existing chat and Gnani voice flow without changing reminders or clock behavior.
- [ ] Test live weather/news, provider failures, and ordinary conversation; report anything that needs manual device testing.