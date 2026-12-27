# Original Round 2 requirements

`[x]` verified locally or in the public repository. `[~]` implemented with verification pending. `[ ]` not complete.

## Required API contract
- [x] `GET /api/health` returns `{ "status": "ok" }`.
- [x] Signup accepts `{email,password,name}` and login accepts `{email,password}`. Both return `{token,user}`.
- [x] Bearer token checks protect predictions, chat, Ask, push subscription and simulation.
- [x] `GET /api/matches` returns the `demo` match.
- [x] `GET /api/matches/:id/balls?since=<seq>` returns ordered stored balls after `seq`.
- [x] `/ws?matchId=<id>&since=<seq>` sends balls with increasing integer `seq`.
- [x] Prediction endpoint accepts innings, over and one of the three required buckets.
- [x] Leaderboard endpoint returns standings.
- [x] Chat accepts `{text}` and broadcasts stored messages.
- [x] Ask accepts `{question}` and returns `{answer}`.
- [x] Simulate endpoint rejects fans and accepts admins.

## M1 Auth and roles
- [x] Email and password signup and login.
- [x] Passwords hashed with scrypt.
- [x] Fan and admin permissions enforced on the server.
- [x] Invalid or expired bearer tokens rejected.
- [~] Google Identity Services button and backend ID token verification implemented. Local Google Cloud origin authorization is pending.

## M2 Live feed and score
- [x] Always-running `demo` T20 simulator emits one delivery every three seconds.
- [x] Simulation starts a new innings and match after completion.
- [x] Every ball is stored with an increasing sequence.
- [x] Runs, wickets, legal balls, overs and run rate are maintained in the delivery score snapshot.
- [x] Wide deliveries do not count as legal balls.
- [~] SQLite state loads from disk at restart. Restart recovery has not had an end-to-end test.
- [x] Schedule, results and points table show the simulated series at `/api/series/demo`.

## M3 Realtime
- [x] Local test with 50 clients received balls under one second. Latest observed maximum was 12 ms on one machine.
- [x] Reconnecting with the last sequence replays missed balls in order before live traffic.
- [x] Client ignores duplicate or older sequences.
- [x] Slow sockets are disconnected to reconnect and replay.
- [ ] Verify the 50-client test against a public deployed link.

## M4 Predictions
- [x] Server accepts a prediction for the next unopened over.
- [x] Once an over begins, its prediction is locked.
- [x] Database unique constraint prevents a second prediction per fan and over.
- [x] Completed overs score the stored prediction and update the leaderboard.
- [~] Contract test verifies an awarded result. Dedicated tests for all correct, adjacent and distant bucket outcomes are pending.

## M5 Fan chat
- [x] Match chat stored in SQLite and broadcast over WebSocket.
- [x] Per-user limit is five messages in ten seconds.
- [x] Abuse rejection responds with HTTP 422 and is covered in the contract test fixture.
- [~] Gemini moderation is implemented. Repeated Gemini calls hit HTTP 429, so sustained real-provider moderation is not verified. Provider failures return 503 and block chat.

## M6 AI
- [x] Per-ball commentary uses delivery facts only and is queued after live ball broadcast.
- [x] Commentary failures are saved for retry.
- [x] Ask answers top scorer directly from stored batting runs.
- [x] Other questions use a model-selected key among server-computed facts and an explicit unknown answer.
- [~] Gemini support is implemented. A demo Gemini request succeeded once. Subsequent calls hit HTTP 429, so ongoing AI commentary, moderation and general Q&A need quota verification.
- [~] Innings summary selects and validates three stored delivery IDs. Gemini runtime and end-to-end delivery have not been verified.

## M7 Product quality
- [x] Responsive mobile scoreboard and ball feed.
- [x] Predictions, standings, chat, Ask, schedule and results UI.
- [x] Loading, empty and connection/error messages are present.
- [x] Visible reconnect state and last-score browser cache.
- [x] Keyboard focus styles and labelled controls are present.
- [x] Reduced-motion preference is supported.
- [~] Mobile browser smoke test found no JavaScript errors. A complete screen-reader walkthrough is pending.
- [x] Bat and ball animation, match score animation and match navigation work in local browser checks.

## Good to have
- [~] Redis primary and socket replica code and Compose setup are present. Two-instance Redis integration test is pending.
- [~] Innings-end summary implementation is present. Verify with an active Gemini quota.

## Bonus
- [~] Wicket push subscription and notification code are present. HTTPS and device verification are pending.
- [~] Installable PWA manifest and service worker are present. Installation testing is pending.
- [~] Static UI assets cache offline. Offline scorecard behavior has not been verified.
- [~] Browser voice question input is present. Target-device testing is pending.

## Testing and submission
- [x] API contract test passes locally with a mock AI provider.
- [x] Reconnect replay and 50-client local test pass.
- [~] Score and prediction tests pass for covered cases. Full three-bucket scoring coverage remains pending.
- [ ] Public-link mandatory feature test and incognito walkthrough.
- [x] Public GitHub repository created after the brief opened.
- [x] `.env` is ignored and was not committed. Repo and history still need final secrets audit.
- [x] README includes setup, `.env.example`, feature notes and AI usage. Dedicated safe test-login instructions remain limited to disposable contract tests.
- [x] `ARCHITECTURE.md` includes diagram, data model and trade-offs.
- [~] Render Blueprint sets a paid always-on service, persistent disk and health endpoint. Render deployment and confirmed availability through 31 January are pending.
- [x] Three-line submission draft is in README.
- [x] Architecture notes explain replay, AI grounding and scale considerations for walkthrough.
- [ ] External scheduled ping. GitHub workflow push lacked the token's `workflow` permission. Render health checks are configured.
