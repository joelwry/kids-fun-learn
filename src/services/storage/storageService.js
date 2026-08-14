import AsyncStorage from '@react-native-async-storage/async-storage';

// A small versioned, namespaced wrapper around AsyncStorage. Nothing in the
// app should call AsyncStorage directly for domain data - go through here so
// keys stay namespaced and corrupt/missing data never crashes a screen.

const NAMESPACE = 'kidsFunLearn';
const STORAGE_VERSION = 1;

const namespacedKey = (key) => `${NAMESPACE}:${key}`;

async function readRaw(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(namespacedKey(key));
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    // Corrupt JSON, storage failure, etc. - never let a bad value crash a screen.
    console.warn(`[storage] Failed to read "${key}", using fallback.`, error);
    return fallback;
  }
}

async function writeRaw(key, value) {
  try {
    await AsyncStorage.setItem(namespacedKey(key), JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`[storage] Failed to write "${key}".`, error);
    return false;
  }
}

async function removeRaw(key) {
  try {
    await AsyncStorage.removeItem(namespacedKey(key));
  } catch (error) {
    console.warn(`[storage] Failed to remove "${key}".`, error);
  }
}

// Add an entry here whenever STORAGE_VERSION is bumped. Each migration
// receives nothing and is responsible for reading/rewriting whatever keys it
// needs via readRaw/writeRaw. Never edit or remove a past migration - append
// a new one instead, so upgrading users always replay the full chain.
const MIGRATIONS = {
  // Example for the future:
  // 2: async () => {
  //   const progress = await readRaw('progress', null);
  //   if (progress) await writeRaw('progress', { ...progress, newField: true });
  // },
};

let migrationPromise = null;

function runMigrations() {
  if (!migrationPromise) {
    migrationPromise = (async () => {
      const currentVersion = await readRaw('storageVersion', 0);
      const pending = Object.keys(MIGRATIONS)
        .map(Number)
        .filter((v) => v > currentVersion)
        .sort((a, b) => a - b);

      let highestApplied = currentVersion;
      for (const version of pending) {
        try {
          await MIGRATIONS[version]();
          highestApplied = version;
        } catch (error) {
          console.warn(`[storage] Migration to v${version} failed; stopping here.`, error);
          break;
        }
      }
      if (highestApplied !== currentVersion) {
        await writeRaw('storageVersion', highestApplied);
      }
      if (currentVersion === 0 && pending.length === 0) {
        // Fresh install, nothing to migrate - just stamp the current version.
        await writeRaw('storageVersion', STORAGE_VERSION);
      }
    })();
  }
  return migrationPromise;
}

export const storageService = {
  STORAGE_VERSION,

  async getItem(key, fallback = null) {
    await runMigrations();
    return readRaw(key, fallback);
  },

  async setItem(key, value) {
    await runMigrations();
    return writeRaw(key, value);
  },

  async removeItem(key) {
    await runMigrations();
    return removeRaw(key);
  },
};

export default storageService;
