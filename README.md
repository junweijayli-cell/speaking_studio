# Speaking Studio

[Open the published website](https://junweijayli-cell.github.io/speaking_studio/).

A workplace public-speaking trainer with browser microphone support, local delivery metrics, and AI coaching through your own Puter account. No Claude runtime, API key, or application backend is required. The website is hosted on GitHub Pages.

## Use the microphone

1. Open the website in a full Chrome or Edge browser window over HTTPS.
2. Choose a practice mode and start a take. Allow microphone access when your browser asks.
3. After a preparation countdown, click **Start speaking** to begin the microphone and timer.
4. Finish the take to settle the last transcript words and see your metrics.

Run **Mic check** first to confirm whether the recogniser retains filler sounds. Choose Singapore, UK, US or Australian English in **Studio settings**. Speaking time begins when the service starts listening, excluding time in the permission dialog.

The app uses `SpeechRecognition` / `webkitSpeechRecognition`. Browser support and organisation policies vary; browsers may send audio to their recognition provider and need an internet connection. This app receives transcript text and does not record or store audio. Unsupported browsers and permission/service failures fall back to typed practice. A declined microphone is not requested again in the same session. Browser speech synthesis reads prompts and model openings aloud. See [MDN's documentation](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).

## Get AI coaching

1. After a take, click **Connect AI coach** in the review panel, or find it in **Studio settings**.
2. Click **Sign in to Puter** and complete sign-in in its window. Allow the popup if blocked.
3. Click **Get AI feedback** to submit that take.

Connecting or signing in does not send a transcript. Each take needs an explicit **Get AI feedback** click. The request sends the transcript, scenario, framework, local metrics and phrase timestamps to Puter and its model provider. Puter manages credentials; no provider key is embedded here.

The coach uses GPT-4.1 mini, bounded structured output and one request per take. It returns fixes, a rewritten opening, framework coverage, three follow-up questions and a next drill. **Stop** aborts the SDK request. Rate limits, expired sign-in, exhausted allowance, invalid responses and timeouts preserve local results and do not trigger an automatic retry.

Each user uses their own Puter allowance. Additional usage can require payment to Puter; the developer does not supply shared AI credits. See [Puter's user-pays model](https://docs.puter.com/user-pays-model/). Disconnect Puter in Studio settings.

## Practice and progress

- **Scenario practice:** 30 built-environment and 30 everyday workplace scenarios, plus your own prompts.
- **Articulation lab:** 10 targets, three pace levels, a visual word beat, word alignment and accuracy multiplied by pace scoring.
- **Framework reps:** PREP, STAR, SCQA, and What-So what-Now what with timed beats.
- **Pressure Q&A:** 15-second answers and follow-up questions from your take.

Includes WPM, fillers/crutches, hedging, acronym flags, sentence load, opening cues, variety, approximate phrase rhythm, editable weights, session charts, streaks, a drill router, dark mode and CSV export.

Takes, settings and custom prompts remain in the page session. Puter sign-in enables coaching, not cloud history or a team board. Export before closing or reloading. Optional authenticated history interfaces are documented in [integration/RUNTIME.md](integration/RUNTIME.md).

Scores are practice indicators. Phrase gaps measure transcript delivery, not silence; sentence load depends on punctuation. Word alignment is a recognition-dependent diction proxy, and typed articulation is labelled text matching. Opening cues are local wording heuristics. AI beat timings are estimates, suppressed without timing evidence.

## Run and publish

Run `npm start`, then open **http://127.0.0.1:4173**. The preview binds only to the local machine; `PORT` selects another port. Use localhost rather than opening from disk for browser microphone and Puter sign-in.

The five website files are `index.html`, `styles.css`, `scenarios.js`, `browser-runtime.js`, and `app.js`. The official Puter v2 SDK loads only after **Connect AI coach** is clicked. The rest of the frontend is self-contained.

Run `npm run build` to regenerate `docs/`. Commit source and generated assets, then push `main`; GitHub Pages publishes `/docs`.

`python scripts/github-publish.py status` checks deployment using an existing Git Credential Manager login. `inspect` checks permissions; `enable` configures Pages. Credentials remain in memory and are never saved here.

## Verification

`npm test` runs 39 core/adapter tests on Node 22.8+. `npm run test:browser` runs 41 Playwright integration tests in Edge. Set `NODE_PATH` to an existing Playwright directory, or install it as a development dependency; `STUDIO_BROWSER=chrome` selects Chrome.

The pressure-test pass reproduced and fixed seven problems. See [PRESSURE-TEST-REPORT.md](PRESSURE-TEST-REPORT.md) for findings, regression checks and remaining verification limits.

Automated tests simulate speech and Puter account/model responses; they do not record your microphone or spend credits. The real official SDK load was also checked without sign-in or inference. See [VERIFICATION.md](VERIFICATION.md) for limits.
