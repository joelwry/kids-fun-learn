jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// react-native-tts is a native module with no web/jest implementation -
// audioService already treats a failing getInitStatus() as "unavailable",
// so a rejecting mock exercises that fallback path the same way a device
// with no TTS engine installed would.
jest.mock('react-native-tts', () => ({
  getInitStatus: jest.fn(() => Promise.reject(new Error('TTS not available in test env'))),
  speak: jest.fn(() => Promise.resolve()),
  stop: jest.fn(),
}));
