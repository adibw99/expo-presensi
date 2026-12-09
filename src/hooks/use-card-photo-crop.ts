import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { type CardPhotoCrop, defaultCardPhotoCrop, restoreCardPhotoCrop } from '@/lib/card-photo';

type Snapshot = { key: string; photo: string; crop: CardPhotoCrop };

export function useCardPhotoCrop(employeeId?: string, photo?: string) {
  const key = employeeId ? `ppnpn.card-photo.v1.${employeeId}` : undefined;
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const current = snapshot?.key === key && snapshot?.photo === photo ? snapshot : undefined;

  useEffect(() => {
    if (!key || !photo) return;
    let active = true;
    void (async () => {
      let crop = defaultCardPhotoCrop;
      try {
        const saved = Platform.OS === 'web' ? globalThis.localStorage?.getItem(key) : await SecureStore.getItemAsync(key);
        const stored = saved ? JSON.parse(saved) as { photo?: string; crop?: unknown } | null : null;
        if (stored?.photo === photo) crop = restoreCardPhotoCrop(stored.crop);
      } catch {
        // The centered crop also works when preferences are unavailable.
      }
      if (active) setSnapshot({ key, photo, crop });
    })();
    return () => { active = false; };
  }, [key, photo]);

  async function save(crop: CardPhotoCrop) {
    if (!key || !photo) throw new Error('Foto profil belum tersedia.');
    const value = JSON.stringify({ photo, crop });
    if (Platform.OS === 'web') globalThis.localStorage.setItem(key, value);
    else await SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
    setSnapshot({ key, photo, crop });
  }

  return { crop: current?.crop ?? defaultCardPhotoCrop, loading: Boolean(key && photo && !current), save };
}
