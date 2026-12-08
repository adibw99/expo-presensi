import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

type Result<T> = { path: string; data?: T; error?: string; pending: boolean };

export function useApiQuery<T>(path: string, { refreshOnResume = false } = {}) {
  const { api } = useSession();
  const active = useRef<AbortController | null>(null);
  const [result, setResult] = useState<Result<T>>();

  const refresh = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setResult((previous) => ({ path, data: previous?.path === path ? previous.data : undefined, pending: true }));
    try {
      const data = await api<T>(path, { signal: controller.signal });
      if (!controller.signal.aborted) setResult({ path, data, pending: false });
    } catch (error) {
      if (!controller.signal.aborted) {
        setResult((previous) => ({ path, data: previous?.data, error: errorMessage(error), pending: false }));
      }
    }
  }, [api, path]);

  useFocusEffect(useCallback(() => {
    void refresh();
    const listener = refreshOnResume ? AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    }) : undefined;
    return () => {
      listener?.remove();
      active.current?.abort();
    };
  }, [refresh, refreshOnResume]));

  const visible = result?.path === path ? result : undefined;
  function updateData(update: (data: T) => T) {
    setResult((previous) => previous?.path === path && previous.data !== undefined
      ? { ...previous, data: update(previous.data) }
      : previous);
  }

  return { data: visible?.data, error: visible?.error, pending: visible?.pending ?? true, refresh, updateData };
}
