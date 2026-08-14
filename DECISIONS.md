# Kids FunLearn — Engineering Decision Log

Running log of non-obvious product/architecture decisions, per CLAUDE.md rule
#8 ("do not silently change product decisions"). Newest entries at the top.

## 2026-08-14 — Test suite, progress persistence for all 5 subjects, real bug caught in browser

**Automated test suite** (CLAUDE.md section 22). Added `jest-expo` (matching
Expo SDK 54) with an AsyncStorage jest mock and a `react-native-tts` mock in
`jest.setup.js`. `npm test` runs it. 23 tests across three files:
- `storageService.test.js` — namespacing, fallback on missing/corrupt JSON,
  round-tripping, key isolation.
- `progressService.test.js` — star awarding (and non-duplication), subject
  percent calculation, badge thresholds, game best-score tracking, and the
  daily-streak state machine (same-day no-op, 1-day-gap extends, bigger-gap
  resets, longest-streak retained), reset behavior.
- `audioService.test.js` — including a regression test for the bug below.

Chose unit tests over component/snapshot tests for this pass: the value here
is verifying the *rules* (streak math, star totals, percent calculations) are
correct, which is exactly what CLAUDE.md section 22 prioritizes ("storage
services... progress calculations... reward calculations"). Screen-level
testing was done as a real browser run instead (see below) rather than
jsdom snapshots, since that catches integration bugs unit tests can't.

**Real bug found and fixed via a browser smoke test.** This environment has
no Android/iOS emulator, but the project already depends on
`react-native-web`, so `expo start --web` plus a scratch Playwright script
against the pre-installed headless Chromium could actually click through the
live app: Home → Learn → Alphabet lesson → back → Games → Number Puzzle →
back → Shape Sorter → back → Home → Rewards → Parent gate. This caught a real
crash that zero static analysis or the unit tests above would have found:
`audioService.speak()` called `Tts.getInitStatus()` without checking that
`Tts` itself was defined first. `react-native-tts` has no web implementation,
so on web the import resolves to `undefined`, and `undefined.getInitStatus`
throws *synchronously* - outside the `.catch()` that was meant to swallow
TTS failures. The same failure mode is possible on a real device too (native
module not linked in a given build), so this wasn't a web-only fix: guarded
`checkReady()` to treat a missing `Tts` object the same as a rejected
`getInitStatus()` call, and added a regression test that mocks
`react-native-tts` as `undefined` to lock the fix in. After the fix, a full
walkthrough of the app in the browser produced zero console errors and zero
uncaught page errors, with screenshots confirming every screen touched in
the previous pass (Home, Learn, Alphabet lesson, Games, Number Puzzle, Shape
Sorter, Rewards empty-state, Parent gate) renders and behaves as intended.

**Progress persistence extended to all 5 subjects.** The previous pass only
wired Alphabet into `progressService` and flagged Numbers/Colors/Shapes/
Animals as deferred. All four now call `progressService.recordSubjectItemComplete`
at the same point their existing "final step passed" state already fires
(no lesson-flow changes), and all four now use `audioService` instead of a
local `console.log` "TTS" stub - the same minimal, low-risk pattern used for
the 3 games in the previous pass. Shapes' final step tracks `{sides, corners}`
separately rather than a single boolean, so its completion check requires
both to be true rather than reusing the Alphabet/Colors/Animals boolean check.

**Removed two more dead files while wiring Numbers:** `src/screens/utils.js`
and `src/screens/utils/number_generator.js` (a debug script that just
`console.log`s a spelling array at module load). Neither was ever imported
by anything - `NumbersLessonScreen` has its own third, independent copy of
the same spelling array inline. Left that inline copy alone rather than
extracting/rewriting it: it works for the currently-supported 0-100 range,
and consolidating three near-duplicate spelling tables into one shared,
tested utility is lesson-logic work worth doing deliberately, not as a
side effect of a cleanup pass.

**Still deferred:** no per-lesson-step persistence within a session beyond
the final "subject item complete" event (steps still reset if a lesson
unmounts mid-flow); no component/UI-level automated tests, only the manual
browser walkthrough above; the three duplicate number-spelling tables
(NumbersLessonScreen's inline copy is the only one left, but it's still
undocumented duplication against the alphabet's cleaner shared-util pattern).

## 2026-08-14 — Clean baseline pass (Step 2 of the takeover plan)

Scope: fix the blockers identified in the handoff audit before touching any
lesson content. No new subjects, no redesign.

**Removed as legacy/unrelated:**
- `src/screens/auth/SignupScreen.js` and the `auth/` folder — unrelated
  escrow-app content ("Join Oblor Escrow..."), imported a component that
  doesn't exist (`EmailVerificationModal`), and depended on `@env`
  (`API_URL`/`PRIVACY_URL`) that isn't configured anywhere. Not part of the
  live navigation tree, so nothing was reachable through it.
- `src/screens/lessons/AlphabetLesson copy.js` — an earlier, less-developed
  draft (inline mock data, mock `speak()`). `AlphabetLesson.js` is the
  canonical file: it uses the shared `alphabetData` util and real TTS, and
  is materially more complete (1279 vs 1025 lines).
- `src/screens/GameDetailScreen.js` and `src/screens/SubjectDetailScreen.js`
  — both were permanent "coming soon" dead ends. Every game and every listed
  subject now has a real screen, so neither placeholder had a legitimate
  destination left to serve.
- Unused dependencies with no references anywhere in `src/`: `axios`,
  `socket.io-client`, `jwt-decode`, `react-native-dropdown-picker`,
  `react-native-modal-dropdown`, `react-native-snap-carousel`,
  `react-native-dotenv` (+ its babel plugin), `date-fns`,
  `@react-native-community/datetimepicker`, `expo-av`, `expo-clipboard`.
  These were carried over from an unrelated project and only add attack
  surface / review burden for a child-directed app.
- A stray 0-byte `com.facebook.react.common.DebugServerException` file
  (an accidentally committed crash artifact).

**Learn tab now only lists implemented subjects.** Music and Science were
in the menu but had no lesson behind them, so tapping them dead-ended on a
placeholder. Removed from `LearnScreen` until a real lesson exists for
either — a child should never hit a wall screen from the main menu.

**Games tab is now wired for real.** `GamesScreen` was navigating to
`GameDetail`, but the root tab rendered `GamesScreen` directly (no such
route existed), and the separate `GameStack.js` referenced lesson
components it never imported. Rebuilt `GameStack.js` to route to the three
real games (Number Puzzle, Shape Sorter, Word Builder) and mounted it as
the Games tab in `MainTabs`. The games list on `GamesScreen` was trimmed
from 6 advertised games down to the 3 that actually exist — the other 3
("Animal Sounds", "Color Memory", "Letter Match") were never built.

**New local-first services** (`src/services/`):
- `storage/storageService.js` — namespaced, versioned AsyncStorage wrapper
  with defensive JSON parsing (corrupt/missing data returns a safe fallback
  instead of throwing) and a migration-chain hook for future schema changes.
- `progress/progressService.js` — one generic learner-progress model shared
  by every subject and game (stars, streak, per-subject completed items,
  per-game plays/completions), instead of a bespoke store per screen.
- `audio/audioService.js` — single reusable TTS wrapper around
  `react-native-tts`. Speech failures (no engine, module not linked) are
  caught and swallowed so a missing voice never breaks a lesson; games fall
  back to haptics only.

**Wired real data in:**
- `RewardsScreen` — replaced the hard-coded 65% bar with live stars/streak/
  badges from `progressService`, with an honest empty state for a brand-new
  learner instead of a fake number.
- `ParentScreen` — replaced the placeholder text with a real dashboard
  (stars, streak, badges, per-subject/per-game progress, reset-progress
  control), gated behind a new `ParentGate` component (a shuffled
  arithmetic question — not real auth, just enough friction that a young
  child won't clear it by accident).
- `HomeScreen` — the Daily Challenge card is now tappable and deterministically
  picks one of the 3 real games per calendar day (same pick all day, works
  offline, no server), and shows the current streak.
- The 3 real games and `AlphabetLesson` now call `progressService` on
  completion, and use `audioService` instead of a local `console.log`
  "TTS" stub.

**Deliberately out of scope for this pass** (tracked for the next session):
- Numbers/Colors/Shapes/Animals lessons do not yet call `progressService`
  per step — only Alphabet (per-letter) and the 3 games record progress
  today. The Parent/Rewards screens show an honest "not started yet" for
  the untouched subjects rather than fake data.
- No per-lesson-step persistence yet (steps still reset on remount within
  a single lesson session, except Alphabet's per-letter completion).
- No automated test suite yet.
- Have not yet run on a physical/emulated Android device — this pass was
  verified via full-repo Babel/JSX compile of every source file and a
  static cross-check that every `navigation.navigate()` target resolves to
  a declared screen (both clean), not a live UI smoke test.
