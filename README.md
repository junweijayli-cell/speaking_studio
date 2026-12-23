# Speaking Studio

A self-contained workplace public-speaking trainer built from the supplied plan. The four application files are `index.html`, `styles.css`, `scenarios.js`, and `app.js`. There are no frontend dependencies, analytics, third-party fonts, API keys, or audio recordings.

**GitHub Pages:** [Open Speaking Studio](https://junweijayli-cell.github.io/speaking_studio/).

The GitHub Pages version provides all four modes in typed practice, local scoring, session progress and CSV export. GitHub Pages does not provide the Claude runtime: microphone capture, AI coaching and account-backed history remain unavailable until that runtime is connected.

## Publish updates to GitHub Pages

Run `npm run build` after changing the application. This copies only the four website assets into `docs/` and adds `.nojekyll`. Commit the source and regenerated `docs/` files, then push `main`. GitHub Pages publishes the `/docs` folder on `main`.

`python scripts/github-publish.py status` checks the Pages deployment using an existing Git Credential Manager login. `inspect` checks the repository and account permissions; `enable` configures `main` + `/docs`. Credentials remain in memory and are never saved to this repository.

## Open the app

Open `index.html` in a browser, or run this command from this folder:

```powershell
node scripts/serve.cjs
```

Then visit **http://127.0.0.1:4173**. The preview server binds only to the local machine and serves only the four application files. `PORT` can select another port. Nothing is sent to a network service by the standalone app.

Typed practice works immediately. Speak using the on-screen timer, paste or type what you said, and set the actual speaking duration before finishing. Without an authenticated host, takes, custom prompts, and preferences remain in memory for the session. Export CSV before closing or reloading.

## Implemented

- Scenario practice with 30 built-environment scenarios, 30 general workplace scenarios, three difficulty levels, and your own prompts.
- Adjustable 0–60 second preparation, timed takes, countdowns, finish/discard, and review.
- Articulation lab with 10 targets, three pace levels, a visual word beat, word-level Levenshtein alignment, and an accuracy × pace score.
- PREP, STAR, SCQA, and What–So what–Now what framework reps with timed beat guidance.
- Standalone 15-second pressure Q&A and follow-ups from completed takes.
- Local WPM, fillers or crutch phrases, hedging, acronym checks, sentence load, opening cues, word variety, and approximate phrase rhythm when live timestamps exist.
- Mic check with raw transcript and explicit user confirmation of filler survival.
- Editable composite weights, light/dark/system themes, responsive layouts, keyboard navigation, reduced motion support, and CSV export.
- Session progress, four trend charts, streaks, practice log, and a weakest-dimension drill router.
- Optional host interfaces for dictation, text-to-speech, one structured AI coach call per take, cancellation, authenticated private history, and opt-in team rollups.

## Claude publication: outstanding integration

**This build has not been published to Claude.** This environment has no Claude Artifact publishing tool, native capability SDK, or ArtifactData access. A directory search found no usable Claude publishing plugin. The `artifact-design` and `dataviz` skills referenced in the plan were not installed; the app instead uses its own CSS tokens and SVG charts.

The app intentionally does not guess a native Claude global or invent SDK calls. It accepts the explicit `window.SpeakingStudioRuntime` bridge described in [integration/RUNTIME.md](integration/RUNTIME.md). A publisher in an authenticated Claude environment must bind the real capabilities to this interface **before `app.js` executes**. `artifact.capabilities.json` preserves the capability declaration specified in the plan; the declaration alone does not connect these services.

For publication, supply the four app files together, bind the native SDK, request the declared capabilities, retain owner-only access initially, and complete the verification in [VERIFICATION.md](VERIFICATION.md). No substitute public hosting or external paid AI service has been configured.

## What scores mean

These are practice indicators, not validated assessments. Live speech supplies transcript text only. Pace and phrase rhythm depend on transcription delivery and a timer. Settled-phrase gaps are not silence measurements. Sentence-load results depend on the punctuation supplied by the recogniser.

Unknown or stripped filler sounds use real-word crutch phrases. A mic check switches to filler sounds only when the user confirms they survived. Diction uses word alignment as a recognition-dependent proxy. Typed articulation is explicitly labelled **text matching**, not spoken diction. Opening strength is a wording heuristic; semantic relevance is assessed by the optional AI coach. Framework beat timings from the coach are labelled estimates and suppressed when timing evidence is absent.

The delivery score is a normalised weighted average of pace, verbal tics, sentence load, opening cues, and word variety. Articulation has its separate accuracy × pace score. Changing weights affects future takes, not historical results.

## Tests

The core tests require only Node 22+ with support for `--test-isolation=none`:

```powershell
npm test
```

Browser tests use Playwright and an installed Edge browser. Install Playwright as a development tool in your own environment, or point `NODE_PATH` to the bundled package directory returned by Codex's workspace dependency tool. Then:

```powershell
npm run test:browser
```

Use `STUDIO_BROWSER=chrome` if Chrome is installed instead of Edge. Browser tests open only a temporary test profile and the local preview server. Voice, AI, and account services are **simulated fixtures in tests**, never fake services in the shipped app. Screenshots and a sample CSV are written under `tests/output/`.

Read [VERIFICATION.md](VERIFICATION.md) for the actual verification record and untested host requirements.
