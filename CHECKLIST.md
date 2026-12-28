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
- [x] Signed-in profile displays identity, points, predictions and chat count; name changes and session revocation pass local API tests.
- [~] Google Identity Services button and backend ID token verification implemented. Local Google Cloud origin authorization is pending.

## M2 Live feed and score
- [ ] Original three-second delivery requirement. The demo defaults to ten seconds by request. Set BALL_INTERVAL_MS=3000 at deployment to restore the required cadence.
- [x] Simulation starts a new innings and match after completion.
- [x] Every ball is stored with an increasing sequence.
- [x] Runs, wickets, legal balls, overs and run rate are maintained in the delivery score snapshot.
- [x] Wide deliveries do not count as legal balls.
- [x] An end-to-end restart test verifies the stored score, sequence, leaderboard, chat and admin session. The next delivery continues the sequence.
- [x] Real schedule shows selected Cricbuzz fixtures, scores and results with source links at `/api/real-matches`; simulated points table remains labelled separately at `/api/series/demo`.
- [~] Real-source score refresh and stale state implemented; public hosting reliability and source-format continuity need observation.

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
- [x] A deterministic over verifies 10 points for the correct bucket, 3 for the adjacent bucket and 0 for the distant bucket. Concurrent duplicate submissions result in one saved entry.
- [x] Four visibly labelled demo participants predict only unopened overs. A test verifies their zero-point pending state, scored points, and stable leaderboard after restart.

## M5 Fan chat
- [x] Match chat stored in SQLite and broadcast over WebSocket.
- [x] Per-user limit is five messages in ten seconds.
- [x] Abuse rejection responds with HTTP 422 and the blocked message stays out of stored chat. Both checks use the contract test fixture.
- [x] A quota failure test verifies chat remains usable with a labelled local abuse filter; obvious abuse still returns HTTP 422.
- [~] A newly supplied Gemini key returned HTTP 200 in one local probe and was saved as the Render secret. Sustained moderation quota is not yet verified. The local fallback filter is less comprehensive.

## M6 AI
- [x] Per-ball commentary is queued after live ball broadcast. The AI chooses a style; the server builds the final line from stored delivery facts, so it cannot contradict the recorded runs or wicket.
- [x] Commentary failures are saved for retry.
- [x] Ask answers top scorer directly from stored batting runs.
- [x] Common score, top scorer, run rate, target, wickets, overs, batting and last-ball questions use server-computed facts. Greetings show supported questions.
- [x] Unsupported questions and AI quota failures return a grounded refusal instead of HTTP 503. The AI can only select from server-computed facts.
- [~] Gemini support is implemented. The new key passed a local HTTP 200 probe and Render accepted the secret update. Ongoing quota and provider features are not yet verified on the live service.
- [x] The mock-provider end-to-end test receives exactly three innings highlights over WebSocket, derived from stored deliveries.

## M7 Product quality
- [x] Responsive mobile scoreboard and ball feed.
- [~] Shared desktop and phone dashboard adds score, latest ball, recent deliveries, prediction, Ask, chat preview and personal rank; responsive browser visual check pending.
- [~] Predictions, chat, Ask and leaderboard pages have the shared responsive design; fan vote/history contract checks pass locally, visual check pending.
- [~] Sky-blue and white palette applied to every route, dialogs, navigation, PWA icon and pitch illustration; visual verification pending.
- [x] Predictions, standings, chat, Ask, schedule and results UI.
- [x] All eight header destinations have separate routes and direct-link coverage in the contract test.
- [x] Signed-in header profile menu with name editing and account stats.
- [x] Loading, empty and connection/error messages are present.
- [x] Visible reconnect state and last-score browser cache.
- [x] Keyboard focus styles and labelled controls are present.
- [x] Reduced-motion preference is supported.
- [~] Mobile Chromium verified opening and closing sign-in using the keyboard. A complete screen-reader walkthrough is pending.
- [x] Bat and ball animation, match score animation and match navigation work in local browser checks.

## Good to have
- [~] Redis primary and socket replica code and Compose setup are present. Two-instance Redis integration test is pending.
- [~] Innings-end summary passes with a mock provider. Verification against Gemini remains blocked by HTTP 429.

## Bonus
- [~] Wicket push subscription and notification code are present. HTTPS and device verification are pending.
- [x] Chromium reported no PWA installability errors in a fresh browser profile.
- [x] Mobile Chromium reloaded the app offline and showed its last saved score.
- [~] Browser voice question input is present. Target-device testing is pending.

## Testing and submission
- [x] API contract test passes locally with a mock AI provider.
- [x] Reconnect replay and 50-client local test pass.
- [x] Score persistence and all three prediction point outcomes pass locally.
- [ ] Public-link mandatory feature test and incognito walkthrough.
- [x] Public GitHub repository created after the brief opened.
- [x] `.env` is ignored. A scan of 64 historical Git blobs found no current configured secrets or recognizable credential patterns.
- [x] README includes setup, environment variables, local test logins, feature notes and AI usage.
- [x] `ARCHITECTURE.md` includes diagram, data model and trade-offs.
- [~] Render Blueprint sets a paid always-on service, persistent disk and health endpoint. Render deployment and confirmed availability through 31 January are pending.
- [x] Three-line submission draft is in README.
- [x] Architecture notes explain replay, AI grounding and scale considerations for walkthrough.
- [ ] External scheduled ping. GitHub workflow push lacked the token's `workflow` permission. Render health checks are configured.
