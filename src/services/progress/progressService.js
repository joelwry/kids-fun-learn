import storageService from '../storage/storageService';

// Generic local learner-progress model shared by every subject/game.
// Nothing here talks to a network - it is pure local read/modify/write on
// top of storageService. Screens should treat this as the single source of
// truth for "what has the child done" instead of keeping their own copies.

const PROGRESS_KEY = 'progress';

// How many discrete items make up "fully complete" for a subject, where that
// concept applies today. Subjects not listed here just show item counts
// instead of a percentage - add an entry once a subject tracks per-item
// completion end to end.
export const SUBJECT_TARGETS = {
  alphabet: 26,
};

export const SUBJECTS = [
  { key: 'alphabet', label: 'Alphabet' },
  { key: 'numbers', label: 'Numbers' },
  { key: 'colors', label: 'Colors' },
  { key: 'shapes', label: 'Shapes' },
  { key: 'animal', label: 'Animals' },
];

export const GAMES = [
  { key: 'number-puzzle', label: 'Number Puzzle', route: 'NumberPuzzleGame' },
  { key: 'shape-sorter', label: 'Shape Sorter', route: 'ShapeSorterGame' },
  { key: 'word-builder', label: 'Word Builder', route: 'WordBuilderGame' },
];

const STARS_PER_ITEM = 1;
const STARS_PER_GAME_COMPLETE = 2;
const STARS_PER_SUBJECT_COMPLETE = 10;

const emptyProgress = () => ({
  subjects: {},
  games: {},
  rewards: { stars: 0 },
  streak: { current: 0, longest: 0, lastActiveDate: null },
  createdAt: new Date().toISOString(),
});

const todayKey = (date = new Date()) => date.toISOString().slice(0, 10); // YYYY-MM-DD

function normalize(data) {
  const base = emptyProgress();
  if (!data || typeof data !== 'object') return base;
  return {
    ...base,
    ...data,
    subjects: { ...base.subjects, ...(data.subjects || {}) },
    games: { ...base.games, ...(data.games || {}) },
    rewards: { ...base.rewards, ...(data.rewards || {}) },
    streak: { ...base.streak, ...(data.streak || {}) },
  };
}

async function load() {
  const raw = await storageService.getItem(PROGRESS_KEY, null);
  return normalize(raw);
}

async function save(data) {
  await storageService.setItem(PROGRESS_KEY, data);
  return data;
}

// Bumps the daily streak at most once per calendar day. Same-day calls are a
// no-op; a one-day gap extends the streak; any bigger gap resets it to 1.
function touchStreak(data) {
  const today = todayKey();
  const { lastActiveDate, current, longest } = data.streak;

  if (lastActiveDate === today) return data.streak;

  let next = 1;
  if (lastActiveDate) {
    const msPerDay = 24 * 60 * 60 * 1000;
    const gapDays = Math.round((new Date(today) - new Date(lastActiveDate)) / msPerDay);
    if (gapDays === 1) next = current + 1;
  }

  return {
    current: next,
    longest: Math.max(longest, next),
    lastActiveDate: today,
  };
}

export const progressService = {
  async getProgress() {
    return load();
  },

  /**
   * Call when the child completes one discrete item within a subject
   * (e.g. finishing all steps for a single alphabet letter).
   */
  async recordSubjectItemComplete(subjectKey, itemId) {
    const data = await load();
    const subject = data.subjects[subjectKey] || { completedItems: [], lastPlayedAt: null };
    const alreadyDone = subject.completedItems.includes(itemId);

    const updatedSubject = {
      completedItems: alreadyDone ? subject.completedItems : [...subject.completedItems, itemId],
      lastPlayedAt: new Date().toISOString(),
    };

    const next = {
      ...data,
      subjects: { ...data.subjects, [subjectKey]: updatedSubject },
      rewards: {
        ...data.rewards,
        stars: data.rewards.stars + (alreadyDone ? 0 : STARS_PER_ITEM),
      },
      streak: touchStreak(data),
    };

    await save(next);
    return next;
  },

  /** Call when an entire subject (every planned item) has been finished. */
  async recordSubjectComplete(subjectKey) {
    const data = await load();
    const next = {
      ...data,
      rewards: { ...data.rewards, stars: data.rewards.stars + STARS_PER_SUBJECT_COMPLETE },
      streak: touchStreak(data),
    };
    await save(next);
    return next;
  },

  /** Call when a mini-game session ends in a win. */
  async recordGameComplete(gameKey, { score = null } = {}) {
    const data = await load();
    const game = data.games[gameKey] || { plays: 0, completions: 0, bestScore: null, lastPlayedAt: null };

    const updatedGame = {
      plays: game.plays + 1,
      completions: game.completions + 1,
      bestScore: score == null ? game.bestScore : Math.max(game.bestScore ?? score, score),
      lastPlayedAt: new Date().toISOString(),
    };

    const next = {
      ...data,
      games: { ...data.games, [gameKey]: updatedGame },
      rewards: { ...data.rewards, stars: data.rewards.stars + STARS_PER_GAME_COMPLETE },
      streak: touchStreak(data),
    };

    await save(next);
    return next;
  },

  /** Picks today's featured game deterministically, so it's stable all day and offline. */
  getTodayDailyPick() {
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0)) / (24 * 60 * 60 * 1000)
    );
    return GAMES[dayOfYear % GAMES.length];
  },

  /** Derived, always-consistent summary for Rewards/Parent screens. */
  async getSummary() {
    const data = await load();

    const subjectsSummary = SUBJECTS.map(({ key, label }) => {
      const value = data.subjects[key] || { completedItems: [], lastPlayedAt: null };
      const target = SUBJECT_TARGETS[key] || null;
      return {
        key,
        label,
        completedCount: value.completedItems.length,
        target,
        percent: target ? Math.min(100, Math.round((value.completedItems.length / target) * 100)) : null,
        lastPlayedAt: value.lastPlayedAt,
      };
    });

    const gamesSummary = GAMES.map(({ key, label }) => {
      const value = data.games[key] || { plays: 0, completions: 0, bestScore: null, lastPlayedAt: null };
      return { key, label, ...value };
    });

    const totalItemsCompleted = Object.values(data.subjects).reduce(
      (sum, s) => sum + s.completedItems.length,
      0
    );
    const totalGameCompletions = Object.values(data.games).reduce(
      (sum, g) => sum + g.completions,
      0
    );
    const distinctGamesPlayed = Object.values(data.games).filter((g) => g.plays > 0).length;

    const badges = [];
    if (data.rewards.stars >= 1) badges.push({ key: 'first-star', label: 'First Star' });
    if (data.streak.current >= 3) badges.push({ key: 'streak-3', label: '3-Day Streak' });
    if (distinctGamesPlayed >= 2) badges.push({ key: 'game-explorer', label: 'Game Explorer' });
    if ((data.subjects.alphabet?.completedItems.length || 0) >= SUBJECT_TARGETS.alphabet) {
      badges.push({ key: 'alphabet-master', label: 'Alphabet Master' });
    }

    return {
      stars: data.rewards.stars,
      streak: data.streak,
      subjects: subjectsSummary,
      games: gamesSummary,
      totalItemsCompleted,
      totalGameCompletions,
      badges,
      hasAnyProgress: totalItemsCompleted > 0 || totalGameCompletions > 0,
    };
  },

  /** Parent-gated destructive action. */
  async resetProgress() {
    const fresh = emptyProgress();
    await save(fresh);
    return fresh;
  },
};

export default progressService;
