describe('audioService', () => {
  afterEach(() => {
    jest.resetModules();
  });

  test('speak() resolves without throwing on a normal call', async () => {
    const audioService = require('../audioService').default;
    await expect(audioService.speak('hello')).resolves.toBeUndefined();
  });

  test('speak() does not crash when the speech engine itself throws', async () => {
    // Regression coverage: speak() must never let a speech-engine failure
    // (no voices installed, platform not supported, module not linked)
    // propagate out and crash the calling screen.
    jest.resetModules();
    jest.doMock('expo-speech', () => ({
      speak: jest.fn(() => { throw new Error('No speech engine available'); }),
      stop: jest.fn(),
    }));
    const audioService = require('../audioService').default;
    await expect(audioService.speak('hello')).resolves.toBeUndefined();
  });

  test('speak() does not crash when the native module itself is unavailable', async () => {
    // A platform/build where the module resolves to undefined entirely
    // (no default export) must not throw synchronously and crash the caller.
    jest.resetModules();
    jest.doMock('expo-speech', () => undefined);
    const audioService = require('../audioService').default;
    await expect(audioService.speak('hello')).resolves.toBeUndefined();
  });

  test('stop() does not throw when the speech engine throws', () => {
    jest.resetModules();
    jest.doMock('expo-speech', () => ({
      speak: jest.fn(() => Promise.resolve()),
      stop: jest.fn(() => { throw new Error('stop failed'); }),
    }));
    const audioService = require('../audioService').default;
    expect(() => audioService.stop()).not.toThrow();
  });

  test('speak() with no text is a no-op', async () => {
    const audioService = require('../audioService').default;
    await expect(audioService.speak()).resolves.toBeUndefined();
    await expect(audioService.speak('')).resolves.toBeUndefined();
  });

  test('success() and failure() speak without throwing', async () => {
    const audioService = require('../audioService').default;
    await expect(audioService.success('Great job!')).resolves.toBeUndefined();
    await expect(audioService.failure('Try again!')).resolves.toBeUndefined();
  });
});
