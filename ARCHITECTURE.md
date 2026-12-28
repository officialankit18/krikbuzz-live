# Architecture
```mermaid
flowchart LR
  Fan[Mobile browser] <-->|HTTP and WebSocket| Node[Node server]
  Clock[10 second timer by default] --> Node
  Node <-->|transactions and replay| DB[(SQLite WAL)]
  Node <-->|background commentary and request classification| AI[LLM]
  Node -->|selected match facts, 2 minute cache| Source[Cricbuzz pages]
```
## Data model
Users own expiring bearer sessions, chat messages and predictions. Balls have a monotonically increasing primary key, match and innings identifiers, the batting outcome and a post-delivery score snapshot. Innings IDs increase across demo loops. Two consecutive innings form one match cycle. A unique database constraint covers user, match, innings and over for each prediction. AI jobs reference committed balls. Summaries store validated highlights for completed innings.

Four passwordless demo accounts are seeded for presentation. They cannot sign in. They submit predictions only for the next unopened over and use the same unique constraint and scoring transaction as fans. The leaderboard shows the current two-innings match cycle and marks demo entries, so points are never presented as real fan activity.

## Replay and scoring
A transaction inserts each ball, updates over points and enqueues commentary when enabled. Broadcast starts after commit. WebSocket upgrade reads every sequence greater than the cursor in order and registers the subscriber in the same synchronous event-loop turn. Simulation cannot interleave these steps. A slow client reconnects to replay. The web client deduplicates by sequence and requests recent history on first load. Wides score extras without advancing legal balls. Odd batting runs and ends of overs swap strike. Wickets bring the next batter in. A partial terminal over settles on its actual total.

## Grounding
The server calculates top scorer, total, run rate, target, wickets, overs, batting team and latest-delivery facts. Q&A exposes only these prepared answer choices and an unknown answer. The model chooses a key, so it cannot insert its own figures. For commentary, AI chooses a style key; the server writes the final sentence from the saved delivery result. A factual sentence is immediately available before AI finishes. Retry jobs persist after failed commentary calls. Summaries accept only three distinct identifiers from the completed innings.

The web server serves the same application shell at eight direct page routes. Client routing shows only the matching page, and WebSocket state continues to use the durable `seq` replay contract after navigation. Ask handles common intents directly from stored live facts, including the latest delivery; Gemini classifies less common questions only when available. Provider errors select the explicit unknown answer.

The Schedule page has a separate real-match feed. It requests selected Cricbuzz score pages from the server, extracts the match ID, innings scores and state, and returns source links and fetch timestamps. The fetch cache refreshes at most once per two minutes and marks old scores stale after five minutes. Recent finished results are fixed facts with source links. The real feed cannot mutate simulator state or predictions. If the page format changes, a match is marked unavailable rather than given a synthetic score. This integration has no licensed ball feed or latency guarantee.

Chat applies a local abuse filter before AI moderation. Provider failures use the same local filter and label the send result; this preserves chat availability with reduced moderation coverage. An HTTP 429 pauses provider calls for five minutes before retrying. A production system should supply sufficient AI quota and a dedicated moderation service. The profile endpoint aggregates per-user predictions, points and chat counts from SQLite and reads the user through the bearer session.

## Scaling walkthrough
A single event loop serializes writes and replay. Very large replays delay live delivery. At 100,000 fans, socket memory, outbound bandwidth, synchronous DB access and replay queues need load measurement. For multiple instances use a single elected simulator, shared transactional storage and Redis fan-out. Capture a replay watermark and buffer newer publications while replaying to it. Recheck gaps against durable storage. Share rate limits across replicas. Load-test the deployed topology before promising latency.
