# FRIDAY Live Weather, News & Web Search

## Build
- Add an explicit weather intent that uses Open-Meteo for city searches or asks for browser location only after a weather request. Return real current conditions and the requested short forecast, with local weather time and attribution.
- Add news and time-sensitive search intents using server-only Tavily and GNews calls. Keep credentials out of the browser; when keys are absent, explain setup instead of returning fabricated results.
- Pass retrieved titles, URLs, dates, and snippets to FRIDAY's existing reply service as clearly untrusted reference material. Preserve the current chat history, voice pipeline, reminders, clock, and interface; render source links as clickable Markdown.
- Add bounded input/result handling, timeouts, safe error states, short-lived duplicate-request caching, and tests for parsing, provider responses, failures, and existing chat behavior.

## Verification
- Run focused tests and check the preview with city weather, denied/unavailable location behavior, missing-key messaging, live search/news when credentials are available, and ordinary chat.
- Report that live provider results cannot be verified until credentials are connected, and that the external chat service source is not available in this repository.

## Technical details
- Use validated TanStack Start server functions for provider calls; Open-Meteo remains keyless. Preserve `FridayAIProvider` and the existing remote chat/TTS services.
- The app is public and the backend has no standard rate-limiting feature. Use request-size and result caps plus caching; do not add a best-effort per-IP limiter without the user's approval.
- Request `TAVILY_API_KEY` and `GNEWS_API_KEY` through the secure secret form after the server-side integration is ready. Do not claim either key is configured until confirmed.
