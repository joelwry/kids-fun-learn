# Kids FunLearn — Engineering Decision Log

Running log of non-obvious product/architecture decisions, per CLAUDE.md rule
#8 ("do not silently change product decisions"). Newest entries at the top.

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
