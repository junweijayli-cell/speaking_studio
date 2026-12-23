# Verification record

## Completed locally

- JavaScript syntax checks for both application scripts.
- 22 Node core tests: all passed.
- 17 browser integration tests in headless Microsoft Edge: all passed.
- All four modes complete a typed take, render feedback, and appear in session progress.
- A deliberate 120-word/60-second fixture reports exactly 120 WPM.
- Alignment covers exact matching, substitutions, insertions, deletions, and empty input.
- Mobile/tablet/desktop widths of 320, 390, 768, 960, and 1440 pixels have no page overflow on the practice screen.
- Visual inspection of desktop practice, mobile practice, dark settings, and a simulated live review.
- A real browser CSV download succeeds, retains the transcript, quotes special characters, and neutralises spreadsheet formula prefixes.
- Custom prompt markup is rendered as inert text.
- Account-free sessions explicitly show that results are not persistent.

## Host behaviour exercised through simulated fixtures

These verify the application-side contract only. No real microphone, Claude model, identity provider, or hosted database was used.

- Start dictation from the click gesture; wait for another click after timed prep.
- Wait for dictation stop and include the final settled phrase before scoring.
- Show the raw mic-check transcript and use the user's filler-survival answer.
- Switch to typed input after permission denial without asking again.
- Stop a voice take when its hard timer expires.
- Make one AI request per take, validate the response, preserve metrics on malformed output, and abort on Stop.
- Respect `not_granted` and `rate_limited` without automatic retries.
- Use authenticated private paths for takes.
- Keep team sharing off by default, send only aggregate fields, and delete the rollup on opt-out.

## Not exercised / publication requirements

- Claude Artifact publication and its supporting-file contract.
- Native SDK binding to the application bridge. The app currently starts in typed mode in an ordinary browser.
- Real mic check: whether filler sounds survive in this organisation's transcriber.
- A real spoken take in each mode in both a Chromium browser and Claude Desktop's main window.
- Live coach JSON streaming, consent, rate limiting, and abort semantics.
- Real text-to-speech playback and prompt/answer sequencing.
- Database listing of `team` and `data/users/<id>/takes` after publication.
- Re-read another user's private path at a lower `as_level`, proving the host denies cross-user access and does not grant owner access.
- Native downloads and host profile resolution.
- Actual Firefox/Safari/mobile capability availability and native consent rejection. The typed fallback was tested by withholding capabilities, not by exercising those hosts.

An authenticated Claude publisher must complete these checks before describing this as a published, organisation-ready artifact. Keep the artifact private until access controls are verified.
