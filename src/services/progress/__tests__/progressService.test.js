import AsyncStorage from '@react-native-async-storage/async-storage';
import progressService, { GAMES, SUBJECT_TARGETS } from '../progressService';

function setNow(iso) {
  jest.setSystemTime(new Date(iso));
}

describe('progressService', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers();
    setNow('2026-01-01T09:00:00.000Z');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('a brand new learner has no progress and an honest empty summary', async () => {
    const summary = await progressService.getSummary();
    expect(summary.stars).toBe(0);
    expect(summary.hasAnyProgress).toBe(false);
    expect(summary.badges).toEqual([]);
    // Every known subject/game shows up even though nothing has been played yet.
    expect(summary.subjects.map((s) => s.key)).toEqual(
      expect.arrayContaining(['alphabet', 'numbers', 'colors', 'shapes', 'animal'])
    );
    expect(summary.games.map((g) => g.key)).toEqual(GAMES.map((g) => g.key));
  });

  test('recordSubjectItemComplete awards a star and tracks the completed item', async () => {
    await progressService.recordSubjectItemComplete('alphabet', 'A');
    const summary = await progressService.getSummary();
    expect(summary.stars).toBe(1);
    expect(summary.hasAnyProgress).toBe(true);
    const alphabet = summary.subjects.find((s) => s.key === 'alphabet');
    expect(alphabet.completedCount).toBe(1);
    expect(alphabet.target).toBe(SUBJECT_TARGETS.alphabet);
    expect(alphabet.percent).toBe(Math.round((1 / SUBJECT_TARGETS.alphabet) * 100));
  });

  test('completing the same item twice does not award a duplicate star', async () => {
    await progressService.recordSubjectItemComplete('alphabet', 'A');
    await progressService.recordSubjectItemComplete('alphabet', 'A');
    const summary = await progressService.getSummary();
    expect(summary.stars).toBe(1);
    const alphabet = summary.subjects.find((s) => s.key === 'alphabet');
    expect(alphabet.completedCount).toBe(1);
  });

  test('mastering every alphabet letter earns the alphabet-master badge', async () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    for (const letter of letters) {
      await progressService.recordSubjectItemComplete('alphabet', letter);
    }
    const summary = await progressService.getSummary();
    expect(summary.subjects.find((s) => s.key === 'alphabet').percent).toBe(100);
    expect(summary.badges.map((b) => b.key)).toContain('alphabet-master');
  });

  test('recordGameComplete increments plays/completions and tracks the best score', async () => {
    await progressService.recordGameComplete('shape-sorter', { score: 4 });
    await progressService.recordGameComplete('shape-sorter', { score: 6 });
    await progressService.recordGameComplete('shape-sorter', { score: 2 });

    const summary = await progressService.getSummary();
    const game = summary.games.find((g) => g.key === 'shape-sorter');
    expect(game.plays).toBe(3);
    expect(game.completions).toBe(3);
    expect(game.bestScore).toBe(6);
  });

  test('playing two different games earns the game-explorer badge', async () => {
    await progressService.recordGameComplete('number-puzzle');
    await progressService.recordGameComplete('word-builder');
    const summary = await progressService.getSummary();
    expect(summary.badges.map((b) => b.key)).toContain('game-explorer');
  });

  describe('daily streak', () => {
    test('the first activity of all time starts a 1-day streak', async () => {
      await progressService.recordGameComplete('number-puzzle');
      const summary = await progressService.getSummary();
      expect(summary.streak.current).toBe(1);
      expect(summary.streak.longest).toBe(1);
    });

    test('a second activity on the same day does not double-count the streak', async () => {
      await progressService.recordGameComplete('number-puzzle');
      await progressService.recordGameComplete('word-builder');
      const summary = await progressService.getSummary();
      expect(summary.streak.current).toBe(1);
    });

    test('activity the following day extends the streak', async () => {
      await progressService.recordGameComplete('number-puzzle');
      setNow('2026-01-02T09:00:00.000Z');
      await progressService.recordGameComplete('number-puzzle');
      const summary = await progressService.getSummary();
      expect(summary.streak.current).toBe(2);
      expect(summary.streak.longest).toBe(2);
    });

    test('skipping a day resets the streak to 1 but keeps the longest streak on record', async () => {
      await progressService.recordGameComplete('number-puzzle');
      setNow('2026-01-02T09:00:00.000Z');
      await progressService.recordGameComplete('number-puzzle');
      setNow('2026-01-05T09:00:00.000Z'); // 3-day gap
      await progressService.recordGameComplete('number-puzzle');

      const summary = await progressService.getSummary();
      expect(summary.streak.current).toBe(1);
      expect(summary.streak.longest).toBe(2);
    });

    test('a 3-day streak earns the streak-3 badge', async () => {
      await progressService.recordGameComplete('number-puzzle');
      setNow('2026-01-02T09:00:00.000Z');
      await progressService.recordGameComplete('number-puzzle');
      setNow('2026-01-03T09:00:00.000Z');
      await progressService.recordGameComplete('number-puzzle');

      const summary = await progressService.getSummary();
      expect(summary.streak.current).toBe(3);
      expect(summary.badges.map((b) => b.key)).toContain('streak-3');
    });
  });

  test('getTodayDailyPick deterministically returns one of the three real games', () => {
    const pick = progressService.getTodayDailyPick();
    expect(GAMES.map((g) => g.key)).toContain(pick.key);
    // Same moment in time -> same pick, so Home doesn't flicker between renders.
    expect(progressService.getTodayDailyPick().key).toBe(pick.key);
  });

  test('resetProgress clears stars, streak, and completed items back to a fresh state', async () => {
    await progressService.recordSubjectItemComplete('alphabet', 'A');
    await progressService.recordGameComplete('number-puzzle');
    await progressService.resetProgress();

    const summary = await progressService.getSummary();
    expect(summary.stars).toBe(0);
    expect(summary.streak.current).toBe(0);
    expect(summary.hasAnyProgress).toBe(false);
  });
});
