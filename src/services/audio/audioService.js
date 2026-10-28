import { Platform, Vibration } from 'react-native';
import * as Speech from 'expo-speech';

// Single reusable speech service. Every lesson/game should call this instead
// of rolling its own console.log "speak" stub.
//
// Uses expo-speech rather than a third-party native TTS module: expo-speech
// ships as part of the managed Expo SDK, so it works in Expo Go and in a
// plain `expo start` dev session with no custom dev client build required.
// A native-module-only TTS library (what this used to use) silently does
// nothing in Expo Go, which is the most common way this app gets previewed
// during development - that made every "Hear it" button a dead button for
// anyone not running a custom build.
//
// speak() never throws: if the platform has no speech engine, or speaking
// fails for any reason, we swallow the error and stay silent rather than
// crashing or blocking a lesson.

function vibrate(pattern) {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(pattern);
  }
}

async function speak(text) {
  if (!text) return;
  try {
    Speech.stop();
    await Speech.speak(text, {
      language: 'en-US',
      pitch: 1.0,
      rate: Platform.OS === 'android' ? 0.9 : 1.0,
    });
  } catch (error) {
    console.warn('[audio] Failed to speak line.', error);
  }
}

function stop() {
  try {
    Speech.stop();
  } catch (error) {
    // Nothing sensible to do if stop() itself fails.
  }
}

/** Speaks text and gives a light positive haptic bump. */
async function success(text) {
  vibrate(150);
  await speak(text);
}

/** Speaks text and gives a distinct "try again" haptic pattern. */
async function failure(text) {
  vibrate([0, 100, 50, 100]);
  await speak(text);
}

export const audioService = { speak, stop, success, failure };
export default audioService;
