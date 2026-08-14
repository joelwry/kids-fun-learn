import AsyncStorage from '@react-native-async-storage/async-storage';
import storageService from '../storageService';

describe('storageService', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('round-trips a value through setItem/getItem', async () => {
    await storageService.setItem('progress', { stars: 5 });
    const value = await storageService.getItem('progress', null);
    expect(value).toEqual({ stars: 5 });
  });

  test('getItem returns the fallback when the key has never been written', async () => {
    const value = await storageService.getItem('neverWritten', 'fallback-value');
    expect(value).toBe('fallback-value');
  });

  test('namespaces every key under kidsFunLearn: so it cannot collide with other AsyncStorage usage', async () => {
    await storageService.setItem('profile', { nickname: 'Ada' });
    const raw = await AsyncStorage.getItem('kidsFunLearn:profile');
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw)).toEqual({ nickname: 'Ada' });
  });

  test('getItem returns the fallback instead of throwing when stored JSON is corrupt', async () => {
    await AsyncStorage.setItem('kidsFunLearn:corrupt', '{this is not valid json');
    const value = await storageService.getItem('corrupt', { safe: true });
    expect(value).toEqual({ safe: true });
  });

  test('removeItem clears a previously written key', async () => {
    await storageService.setItem('temp', 'value');
    await storageService.removeItem('temp');
    const value = await storageService.getItem('temp', 'gone');
    expect(value).toBe('gone');
  });

  test('different keys do not overwrite each other', async () => {
    await storageService.setItem('a', 1);
    await storageService.setItem('b', 2);
    expect(await storageService.getItem('a')).toBe(1);
    expect(await storageService.getItem('b')).toBe(2);
  });
});
