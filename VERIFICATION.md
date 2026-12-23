# Verification record - browser microphone and Puter coaching

## Passed

- JavaScript syntax checks.
- 36 core and adapter tests: scenarios, metrics, alignment, weights, state, CSV, streaks, speech lifecycle, Puter requests and error handling.
- 25 browser integration tests in temporary headless Edge profiles.
- All four typed modes, session progress and CSV downloads.
- The real official Puter v2 SDK loads through the preview server CSP with no browser errors, reports signed-out status, and makes no inference request in this check.
- Responsive practice at 320, 390, 768, 960 and 1440 pixels. Puter setup and review also fit 320 pixels.
- Visual inspection of mobile Puter settings and AI review.

## Browser speech verified with native-API fixtures

- Initial native start stays on the click stack; prep waits for another click.
- Speaking time starts on listening, after permission delay.
- Partial text stays separate, cumulative final results are not duplicated, and final words settle before scoring.
- Browser-service pauses resume the current take; finishing prevents restarts.
- Permission, capture and network errors fall back to typed practice. A mid-take error preserves settled words.
- Hard timers stop recognition and finish awaits its end event.
- Recognition accent is validated and used for subsequent takes.

## Puter verified with SDK-boundary fixtures

- Completing a take loads no SDK and invokes no model.
- Sign-in starts on a click gesture. Cancelling does not send a transcript.
- Only Get AI feedback submits the take.
- One bounded GPT-4.1 mini call passes JSON schema and abort signal, with no automatic fallback or retry.
- Readable verdict text streams while structured output accumulates; validation runs before rendering.
- Stop aborts the SDK request.
- Quota, rate-limit, sign-in and invalid-response errors preserve deterministic feedback.
- Optional host-bridge compatibility, private account paths and aggregate-only team records remain covered by regression tests.

## Requires the user's permission and account

- Human speech through a physical microphone and the browser vendor's actual recognition service.
- Puter sign-in, provider consent and an authenticated live model response using that user's allowance.
- Actual exhausted billing allowance or provider outage.
- Safari, Firefox, mobile and organisation-managed speech policies.

Tests verify implementation and failure handling; they do not establish recognition-service availability on every browser or network. Typed practice remains available. Puter sign-in does not activate persistent history.

The original plan's optional Claude publication and cross-user hosted database checks remain unperformed. The GitHub Pages site does not require those services.
