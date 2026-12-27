# Evaluation checklist
Checked items have local evidence. Live-link evaluation is pending.
- [x] Local contract test passes for health, auth, fan role enforcement and admin simulation.
- [x] Stored delivery runs and legal-ball totals agree with the score snapshot in the test.
- [x] 50 local WebSocket clients received the tested deliveries in order within one second. Reconnect replay matched stored sequences.
- [x] Prediction locking, duplicate prevention and awarded leaderboard points exercised locally.
- [x] Chat success, abuse rejection (422) and rate limit (429) exercised in basic-filter mode.
- [x] Stored top-scorer answer and unsupported-question refusal exercised in fallback mode.
- [x] Mobile Chromium loaded the live scoreboard at 390 px width.
- [ ] M1–M7 full verification on the public deployment, including accessibility, network interruption and cross-device interaction.
- [ ] Real provider verification for moderation, commentary, Q&A and three-highlight innings summary.
- [ ] Two-instance Redis fan-out.
- [ ] Wicket push notifications.
- [ ] Offline scorecard and voice question capture implemented, device checks pending.
- [ ] Public incognito smoke test, final URLs and availability through 31 January.
