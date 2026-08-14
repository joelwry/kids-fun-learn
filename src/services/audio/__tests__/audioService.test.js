describe('audioService', () => {
  afterEach(() => {
    jest.resetModules();
  });

  test('speak() resolves without throwing when the TTS engine rejects init (no voices/offline)', async () => {
    // jest.setup.js's default mock rejects getInitStatus, simulating a
    // device with no TTS engine available.
    const audioService = require('../audioService').default;
    await expect(audioService.speak('hello')).resolves.toBeUndefined();
  });

  test('speak() does not crash when the native module itself is unavailable', async () => {
    // Regression test: react-native-tts has no web implementation, so on
    // some platforms/builds the import resolves to undefined entirely
    // (not just a rejecting method). Accessing Tts.getInitStatus() on
    // undefined must not throw synchronously and crash the caller.
    jest.resetModules();
    jest.doMock('react-native-tts', () => undefined);
    const audioService = require('../audioService').default;
    await expect(audioService.speak('hello')).resolves.toBeUndefined();
  });

  test('stop() does not throw when the native module is unavailable', () => {
    jest.resetModules();
    jest.doMock('react-native-tts', () => undefined);
    const audioService = require('../audioService').default;
    expect(() => audioService.stop()).not.toThrow();
  });

  test('speak() with no text is a no-op', async () => {
    const audioService = require('../audioService').default;
    await expect(audioService.speak()).resolves.toBeUndefined();
    await expect(audioService.speak('')).resolves.toBeUndefined();
  });
});
