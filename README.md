# Krikbuzz Live
A mobile cricket match centre with an always-running India vs Australia T20 simulation. The header opens separate Live match, Schedule, Points table, Ball by ball, Predictions, Leaderboard, Fan chat and Ask AI pages. Open match data without signing in. Sign in to predict an over, chat or ask a question.

The header, favicon, PWA icon and wicket notifications use the supplied Krikbuzz Live logo asset in `public/logo.png`.

The match page presents the same scorecard, recent-ball chips, latest commentary, prediction controls, grounded Ask form, chat preview and personal leaderboard rank on desktop and phones. Cards form a wider grid on desktop and a single column on phones. The pitch animation appears below the cards. A fixed bottom bar opens the five main fan destinations on phones; the desktop header offers all page links. Each figure comes from the same simulator, chat and leaderboard endpoints as the full pages.

The full Predictions page shows the next over, real fan votes by bucket, and a signed-in fan's recent predictions and awarded points. Fan Chat uses live message bubbles and keeps the existing five-per-ten-seconds limit and moderation. Ask displays the current session's question and grounded answer together. Leaderboard highlights the signed-in fan's rank. All pages share a responsive sky-blue and white theme with red-orange accents for live action and important selections.

## Run
Use Node 24. From the repository root run `npm ci`, copy `.env.example` to `.env`, replace the example admin password and run `npm start`. Open http://localhost:3000. The simulator produces one delivery every ten seconds by default and resumes from SQLite after a restart. Run `npm test` for the local contract suite.

## Accounts
Create a fan login using **Sign in → Create account**. After login, the header shows the fan avatar and name; open it to see points, predictions, messages, and edit the display name. `GET /api/me` returns the signed-in profile, `PATCH /api/me` updates its name, and `POST /api/auth/logout` revokes the session. For local admin testing, use ADMIN_EMAIL and ADMIN_PASSWORD from your private environment on the first run. Admin credentials are inserted only if that email is unused. Automated tests create disposable fan and admin accounts in a temporary database. For a manual local fan test, register `fan@example.test` with a password of your choice. For an admin test, use the email and password from your private local environment. Supply your own production administrator credentials on Render.

## Configuration
PORT selects the HTTP port. DATA_DIR must point to durable storage. Set LLM_PROVIDER=gemini, LLM_API_KEY and LLM_MODEL for Gemini. Set GOOGLE_CLIENT_ID for Google sign-in. Register the Render URL as an authorized origin in Google Cloud. Ask answers common questions from server-computed live facts even during an AI outage; unsupported questions return a clear refusal. Gemini can classify additional questions but cannot create answer numbers. Without credentials, deliveries have factual template commentary and chat uses a local abuse filter. Chat normally uses Gemini moderation; if the provider is unavailable, local filtering keeps chat open and the send result labels this mode. Local filtering is less comprehensive than Gemini moderation. A Gemini HTTP 429 pauses new AI requests for five minutes before retrying, to avoid exhausting quota repeatedly. Never commit the environment file.

## Hosting
Deploy the Dockerfile on a continuously running service with a persistent volume mounted at /data and HTTPS/WSS enabled. Run exactly one replica. Use /api/health as the health check. The same origin serves the client, API and WebSocket. A stateless deployment needs a different persistence and simulator design. Keep the instance and disk provisioned through the evaluation period.

## Verification and AI usage
See CHECKLIST.md for tested and pending features and ARCHITECTURE.md for the walkthrough. Codex assisted with server, UI, test design, documentation and local verification. At runtime, an optional LLM selects a commentary style, classifies chat, selects a stored answer and picks three innings highlights. The server renders commentary from recorded delivery facts. The separate real-cricket schedule reads compact match facts from Cricbuzz.

## Submission draft
An always-live T20 match centre streams sequenced deliveries and replays missed balls after reconnects.
Fans predict over totals, follow the leaderboard and chat alongside the score. Four labelled simulated participants also predict upcoming overs so a fresh leaderboard is populated. Their points are awarded only after an over finishes, using the same 10/3/0 rules as real fans.
The match assistant answers from stored innings facts and supports ball commentary and innings highlights.

## AI and animation update
For local AI, install Ollama and pull `qwen3.5:2b`, then set `LLM_PROVIDER=ollama` and `LLM_MODEL=qwen3.5:2b` in .env. Ollama must be running at 127.0.0.1:11434. For hosted AI use the API settings above. The animation follows new live deliveries; replay does not animate historical balls. Set BALL_INTERVAL_MS=3000 in the deployment environment to use the original three-second interval required by the brief.

## Redis and push
`compose.yaml` describes a primary, Redis and a socket replica. The primary owns SQLite and the simulator. Replicas forward HTTP and replay to the primary and subscribe to Redis. Supply a .env file before running Docker Compose. Push alerts require HTTPS or localhost and browser support. Configure VAPID_SUBJECT with a contact email for production. Push keys are stored in the database.

## Live checks
Run `npm run test:live -- https://your-host.example` to check 50 connections and replay. The latency measurement uses server and client clocks, which must be synchronized. See CHECKLIST.md for verification status.


## Render deployment
Connect this public repository to Render as a Blueprint using render.yaml. Choose a paid service with its persistent disk and set LLM_API_KEY, GOOGLE_CLIENT_ID, ADMIN_EMAIL, ADMIN_PASSWORD and VAPID_SUBJECT as secret environment values. The Blueprint owns one continuously running service. Render checks /api/health. Its paid service and persistent disk keep the simulator and data available. GitHub Actions ping setup is pending because the connected GitHub token lacks workflow permission.

## Real schedule and simulated standings
The Schedule page shows selected current, upcoming and recently completed cricket fixtures from [Cricbuzz](https://www.cricbuzz.com/cricket-schedule/series/all), with direct source links on every card. `GET /api/real-matches` reads compact scores and match states from selected public Cricbuzz match pages on demand, caches them for two minutes, and marks scores stale after five minutes without an update. Recent completed results are recorded from linked Cricbuzz series pages. Source availability and page-format changes may interrupt this feed; the UI displays that state instead of inventing a score. This schedule is informational and does not drive the simulator or ball feed.

The live India vs Australia T20 match and its Points table remain explicitly labelled as simulated. The scoreboard, predictions and leaderboard use the simulator's stored deliveries. The simulated series endpoint remains `GET /api/series/demo` for compatibility with the original match ID. Its team standings award two points for a win and one for a tie.
