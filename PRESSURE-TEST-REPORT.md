# Speaking Studio pressure-test report

Result: seven reproducible problems fixed. The final suite passed **80 tests**: 39 core/adapter tests and 41 browser integration tests. This was functional stress and failure-recovery testing, not a production concurrency benchmark.

## Findings and fixes

| Problem | Reproduction and effect | Fix |
| --- | --- | --- |
| Cancelling microphone startup disabled later attempts | Discard a take or stop a mic check while the permission prompt is still pending. The intentional cancellation was treated as a microphone failure, leaving typed mode for the rest of the session. | Distinguish intentional cancellation from errors. Ignore cancelled startup callbacks, preserve microphone availability, and block scoring before listening begins. |
| AI cancellation and timeout could remain pending | Supply an SDK call or stream read that never resolves and ignores AbortSignal. The app's pending promise did not settle after Stop or the deadline. | Bound both initial response and stream reads with an abortable wait, signal cancellation to the SDK, release application timers/listeners and ignore stale request completions. |
| AI could attribute an invented line to the speaker | Return valid coach JSON with a strongest line absent from the transcript. The UI displayed it as the speaker's quote. | Validate the quoted words against the transcript before rendering coaching. Reject mismatches and keep local results without an automatic retry. |
| Long custom text was clipped on mobile | Use maximum-length unbroken words in title, role, audience, ask and constraint fields at a 320-pixel viewport. Several fields exceeded their containers and were clipped. | Wrap user-controlled text and allow the affected grid/flex children to shrink. |
| Coach connection erased unsaved score weights | Change a weight, then connect the AI coach before saving. Connection-state rendering restored the previous saved weight. | Keep unsaved weights as a draft across connection updates. Save and Reset explicitly clear the draft. |
| Logo did not navigate to practice | Open progress, then click the Speaking Studio logo. Only the URL hash changed; the progress view remained. | Route the logo through the same guarded navigation as the sidebar. |
| Secondary text had insufficient contrast | Light-theme secondary text measured 3.88:1 on the sidebar, 4.13:1 on the background and 4.42:1 on paper. | Darken the secondary text token. The same surfaces now measure 4.77:1, 5.08:1 and 5.44:1 respectively. This checks contrast only, not full accessibility conformance. |

Each finding was demonstrated with a failing check before its fix. The seven root causes correspond to multiple failing assertions where both variants were tested, such as pending mic checks and pending takes.

## Additional pressure scenarios passed

- Twenty completed takes across all four modes, with no practice interval left running.
- Repeated Finish clicks: one microphone stop and one saved take.
- Blank input and invalid durations: remain editable; no invalid take is saved.
- A 12,000-character articulation transcript: completes without an app error.
- Long custom fields and coach setup at 320 pixels: no clipped text or page overflow in the tested views.
- Blocked Puter SDK download: explicit error followed by a successful retry without losing the take.
- Blocked/cancelled Puter sign-in: no model call; usable sign-in retry.
- An unresponsive SDK at the 90-second deadline: exits coaching and preserves local metrics.
- Old aborted work while beginning a new coaching request: cannot overwrite the new status.
- Keyboard mode navigation: selected tab and focus remain aligned.
- Existing coverage continues to check all four modes, transcript alignment, pace, CSV export, permission denial, final-word settling, model quota/rate-limit errors and optional account storage.

## Verification limits

Speech, account and model failure cases use fixtures at the native browser/SDK boundaries. The app's actual adapter and UI run in headless Microsoft Edge; tests do not record the user's microphone, authenticate their Puter account or spend their allowance.

A physical microphone and the browser vendor's actual recognition service still need a human permission-enabled check. An authenticated model reply, provider consent and billing-side cancellation still need a signed-in Puter account. The cancellation checks establish application recovery and cancellation signaling, not a guarantee about a provider's final charge.

No Safari, Firefox or mobile-device recognition service, multi-user production load or hosted private database isolation test was performed. History is intentionally session-only on the GitHub Pages version; reload clears takes, so export is still required to keep them.
