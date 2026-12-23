# Host bridge contract

The website now uses `browser-runtime.js` by default: browser speech recognition, speech synthesis, and manual Puter AI coaching. It runs on GitHub Pages without Claude. To substitute an authenticated host bridge, set `window.SpeakingStudioRuntime` before `browser-runtime.js` executes; an existing bridge is preserved. Missing capabilities are `null` or omitted. These are **application-defined interfaces**, not Claude's native SDK signatures.

The browser coach has `manual: true`, so completing a take never automatically submits it. It supplies `load()`, synchronous-on-click `connect()`, `disconnect()`, and a readable `status` for onboarding. Its `json()` method maps the coach request to Puter's supported streaming and structured-output interfaces. Browser speech also supports `onError(error)` for failures after listening has started. The app remains compatible with the original host bridge below.

```typescript
interface SpeakingStudioRuntime {
  dictation?: {
    start(callbacks: {
      onState(state: string | { state: string }): void;
      onPartial(text: string | { text: string }): void;
      onFinal(text: string | { text: string }): void;
    }): Promise<void>;
    stop(): Promise<void>;
  } | null;
  tts?: {
    speak(request: { text: string }): Promise<void>;
    stop?(): Promise<void>;
  } | null;
  sample?: {
    json(request: {
      system: string;
      prompt: string; // JSON context: scenario, transcript, metrics, timing
      schema: object;
      cache: false;
      modelTier: 'default';
      signal: AbortSignal;
      onText(text: string): void; // accumulated plain-language verdict
    }): Promise<CoachResult | { data: CoachResult }>;
  } | null;
  user?: {
    current(): Promise<{ id: string; name: string } | null>;
    profiles(ids: string[]): Promise<Array<{ id: string; name: string }>>;
  } | null;
  db?: {
    get(path: string): Promise<object | null>;
    list(collectionPath: string): Promise<Array<object>>;
    set(path: string, value: object): Promise<void>;
    delete(path: string): Promise<void>;
  } | null;
  downloads?: {
    download(request: {
      filename: string;
      mimeType: string;
      content: string;
    }): Promise<void>;
  } | null;
}
```

The adapter must resolve every page of a `db.list` before returning its array. Reads may also return `{ data: document }`, and list may return `{ items: documents }`. The database must provide the complete private history; partial lists would otherwise undercount streaks and team rollups. Missing documents return `null`.

Dictation must send **incremental settled phrases**, not a repeated cumulative transcript. The app appends each `onFinal`, stamps `performance.now()`, and displays `onPartial` separately. `stop()` must resolve after the last final callback; otherwise the host cannot guarantee that final words are scored. If the native API is cumulative, convert it in the adapter.

`dictation.start()` is invoked synchronously in the click handler. After a timed preparation period the page waits for another click before starting a microphone. No permission probe is made before `start`. Reject with a normalised `error.code` such as `not_granted` or `no_gesture`. The session switches to typed input and does not request dictation again after rejection. The host must retain control of the microphone; the bridge supplies no raw audio.

The AI adapter must pass through aborts and normalise errors to `not_granted`, `sampling_disabled`, `rate_limited`, `unavailable`, or `AbortError`. Disabled or declined coaching stays disabled for the session. Rate limits do not auto retry. The app makes one request per new take and validates the response before rendering. Do not stream partial JSON to `onText`; forward only an accumulated readable verdict.

The coach result has these fields:

```typescript
interface CoachResult {
  verdict: string;
  strongest_line: string;
  fixes: string[]; // at most three
  rewritten_opening: string;
  beat_map: Array<{
    beat: string;
    covered: boolean;
    order: number | null;
    seconds: number | null;
    evidence: string;
  }>;
  followups: [string, string, string];
  next_drill: string;
  scores: {
    clarity: number;
    structure: number;
    concision: number;
    confidence: number;
  }; // each 0–100
}
```

## Storage and privacy

The bridge must enforce access control on the server. Namespacing paths in client code does not establish privacy.

- Identity must come from the authenticated host, never a user-entered name or local profile switcher.
- The app uses `data/users/<encoded-authenticated-id>/takes/<unique-timestamp-id>` for takes and `data/users/<encoded-authenticated-id>/settings/{preferences,prompts}` for preferences and custom prompts.
- Verify how the native platform represents the `data` root and path segments. Map the app's paths to native paths correctly; do not create a shared collection with the same name and assume it is private.
- Only that user may read/write their private paths. The artifact owner must not gain access to colleagues' private history.
- The team collection may be read by permitted viewers. Each user may write/remove only `team/<their-authenticated-id>`. Team membership and private artifact sharing must be enforced by the host.
- A rollup contains exactly `id`, `takes`, `streak`, `lastPractised`, and `bestScore`. Names are resolved through `user.profiles` when rendering. It never contains a transcript, custom prompt, or feedback.
- Team sharing defaults to false. Opt-out persists the preference before removing the shared document, and shows a retry if removal fails.
- Do not reuse this bridge across signed-in users in the same page instance. Reload on account changes to clear session state.
- No localStorage or IndexedDB copy of private history is created. Without both `db` and a signed-in `user`, history is session-only.

Use `artifact.capabilities.json` as the declaration requested by the source plan, and verify those rules against the actual platform before publication. A mock test of application paths is not a substitute for a real lower-role access check.
