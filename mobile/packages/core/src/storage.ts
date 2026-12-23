import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Sign-in tokens live in the phone's keychain/keystore. Entries there are limited to about 2 KB,
// so a session is stored in numbered pieces.
const SIZE = 1800;
const safe = (k: string) => k.replace(/[^\w.-]/g, '_');

const phone = {
  async getItem(key: string) {
    const k = safe(key);
    const n = Number(await SecureStore.getItemAsync(`${k}.n`));
    if (!n) return null;
    const parts = await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(`${k}.${i}`)));
    return parts.some((p) => p === null) ? null : parts.join('');
  },
  async setItem(key: string, value: string) {
    const k = safe(key);
    const before = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0;
    const n = Math.ceil(value.length / SIZE);
    for (let i = 0; i < n; i++) await SecureStore.setItemAsync(`${k}.${i}`, value.slice(i * SIZE, (i + 1) * SIZE));
    await SecureStore.setItemAsync(`${k}.n`, String(n));
    for (let i = n; i < before; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
  },
  async removeItem(key: string) {
    const k = safe(key);
    const n = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0;
    await SecureStore.deleteItemAsync(`${k}.n`);
    for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
  },
};

const web = {
  getItem: async (k: string) => globalThis.localStorage?.getItem(k) ?? null,
  setItem: async (k: string, v: string) => globalThis.localStorage?.setItem(k, v),
  removeItem: async (k: string) => globalThis.localStorage?.removeItem(k),
};

export const sessionStorage = Platform.OS === 'web' ? web : phone;
