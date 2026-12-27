# Krikbuzz Live launch checklist

## Local verification
- [x] Health endpoint and signup/login, fan/admin permissions.
- [x] Sequenced ball storage and score calculation, including legal balls.
- [x] Predictions lock, one entry per fan and leaderboard points in contract tests.
- [x] 50 local WebSocket clients and reconnect replay. Latest run observed 12 ms max latency. A single machine run does not establish public-load latency.
- [x] Match animation, eight navigation items, schedule, results and standings. Mobile browser loaded schedule and standings without console errors.
- [x] Demo fixtures report simulated times and outcomes from stored innings. There is no official fixture feed.

## Provider checks
- [x] Gemini Client ID configuration is present locally.
- [x] Gemini accepted one generation request.
- [ ] Google rejects localhost until `http://localhost:3000` is added under Authorized JavaScript origins.
- [ ] Repeated Gemini calls were rate limited with HTTP 429. App moderation and general questions returned HTTP 503. Confirm enough Gemini quota for sustained commentary, moderation and Q&A.
- [ ] Test Google sign-in after the localhost origin is authorized.
- [ ] Test Google sign-in again with the deployed Render origin.

## Render launch
- [x] Render Blueprint defines a paid web service, persistent disk and `/api/health`.
- [ ] Deploy the Blueprint and set `LLM_API_KEY`, `GOOGLE_CLIENT_ID`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `VAPID_SUBJECT` in Render.
- [ ] Test the public health endpoint, incognito signup/sign-in, predictions, chat and Ask the match.
- [ ] Run `npm run test:live -- https://your-service.onrender.com` against the public URL.
- [ ] Verify restart persistence and keep the paid instance available through 31 January.

## Optional work
- [ ] Run two-instance Redis integration.
- [ ] Verify push alerts on HTTPS and a supported mobile browser.
- [ ] Verify offline scorecard and voice input on mobile.
- [ ] Complete keyboard and screen-reader walkthrough.
- [ ] Verify AI three-highlight innings summary with enough provider quota.

## CI ping
- [ ] GitHub scheduled ping workflow. Push was rejected because the linked GitHub token lacks workflow permission. Render service health check is configured.
