# Evaluation checklist

## Verified locally
- [x] API contract, signup/login, roles and admin simulation.
- [x] Stored scores, legal ball counts, prediction locking and scoring in contract tests.
- [x] 50 simultaneous local clients, ordered replay and reconnect. Run `npm run test:live -- http://localhost:3000` against a running server.
- [x] Real local Ollama model generated delivery commentary and moderated friendly and abusive chat.
- [x] Mobile layout and live scoreboard previously loaded in headless Chromium.

## Implemented, verification pending
- [ ] Bat and ball animation on each live delivery, with reduced-motion support.
- [ ] AI Q&A with stored facts. Verify top scorer and unsupported questions with the deployed provider.
- [ ] Redis primary and replica configuration. Requires a running Redis service for integration testing.
- [ ] Three-highlight innings summaries with the configured model.
- [ ] Push notifications for wickets. Requires HTTPS and browser permission.
- [ ] Offline scorecard and voice input. Verify on target mobile browsers.
- [ ] Keyboard and screen reader walkthrough.
- [ ] Restart persistence and full prediction bucket coverage.

## Deployment
- [x] Public GitHub repository created after the brief unlocked.
- [x] README, architecture, environment example and local tests.
- [ ] Always-on public hosting with persistent storage and AI credentials.
- [ ] Run the 50-client test against the public URL and verify incognito flows.
- [ ] Keep hosting available through 31 January.

## Latest implementation
- [x] Gemini generateContent support and Google ID token verification implemented.
- [x] Render Blueprint includes a persistent disk and /api/health.
- [ ] External ping workflow pending because the connected GitHub token lacks workflow permission. Render health check is configured.
- [x] 50-client localhost run and reconnect passed again after animation changes.
- [ ] Gemini API key and Google OAuth Client ID provisioned and verified.
- [ ] Render account linked, Blueprint deployed and live URL tested.

## Gemini credential check
- [x] Demo Gemini key configured only in ignored local .env and app switched to Gemini provider.
- [ ] Gemini API generation blocked by 429 RESOURCE_EXHAUSTED from Google for gemini-2.5-flash. Chat fails closed with 503 when moderation is unavailable. AI commentary and general Q&A cannot pass the live provider check until project quota is available.

## Pre-launch recheck
- [x] Local Google Client ID configured and served by the app. Google still rejects http://localhost:3000. Add that exact URL under Authorized JavaScript origins for the same client, then verify again. Add the Render origin after deployment.
- [x] Browser smoke test previously confirmed live pitch animation and navigation at 390 px.
- [ ] Gemini accepted an isolated request, but repeated calls returned HTTP 429 and in-app moderation and general Q&A returned 503. Verify sustainable quota for commentary, chat, and Q&A before marking AI ready.
- [ ] Confirm Render secrets, public health and authenticated flows, then run the 50-client test against the public URL.

- [x] Demo series schedule and points table. Verified results filtering on mobile and run wins, wicket wins, ties and points calculation locally.
