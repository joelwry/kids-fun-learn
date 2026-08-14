import { Platform, Vibration } from 'react-native';
import Tts from 'react-native-tts';

// Single reusable speech service. Every lesson/game should call this instead
// of rolling its own console.log "speak" stub. If the TTS engine can't
// initialize (no native voices, module not linked in this build, offline
// device with no engine installed) we swallow the error and stay silent -
// a missing voice must never crash or block a lesson.

let readyPromise = null;

function checkReady() {
  if (!readyPromise) {
    // Wrapped in Promise.resolve().then() so that Tts being entirely
    // undefined (native module not linked on this platform/build, e.g.
    // react-native-tts has no web implementation) rejects the promise
    // instead of throwing synchronously and crashing the caller.
    readyPromise = Promise.resolve()
      .then(() => {
        if (!Tts || typeof Tts.getInitStatus !== 'function') {
          throw new Error('react-native-tts is not available in this environment.');
        }
        return Tts.getInitStatus();
      })
      .then(() => true)
      .catch((error) => {
        console.warn('[audio] TTS engine unavailable; speech will be skipped.', error);
        return false;
      });
  }
  return readyPromise;
}

function vibrate(pattern) {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(pattern);
  }
}

async function speak(text) {
  if (!text) return;
  const ready = await checkReady();
  if (!ready) return;
  try {
    Tts.stop();
    await Tts.speak(text);
  } catch (error) {
    console.warn('[audio] Failed to speak line.', error);
  }
}

function stop() {
  try {
    Tts.stop();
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
