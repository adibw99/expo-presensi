import * as SecureStore from 'expo-secure-store';
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { useDiagnostics } from '@/hooks/use-diagnostics';
import { useAttendancePushRegistration } from '@/hooks/use-attendance-push';

import { ApiError, type ApiOptions, type EmployeeProfile, type Envelope, type Login, request } from './api';

type Session = { token: string; expiresAt: string; employeeId?: string };
const key = 'ppnpn.session.v1';

async function readSession() {
  if (Platform.OS === 'web') return globalThis.sessionStorage?.getItem(key);
  return SecureStore.getItemAsync(key);
}

async function storeSession(session: Session | null) {
  if (Platform.OS === 'web') {
    if (session) globalThis.sessionStorage?.setItem(key, JSON.stringify(session));
    else globalThis.sessionStorage?.removeItem(key);
  } else if (session) {
    await SecureStore.setItemAsync(key, JSON.stringify(session), { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

type SessionContext = {
  loading: boolean;
  signedIn: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  api: <T>(path: string, options?: ApiOptions) => Promise<T>;
  authorized: (path: string, options?: ApiOptions) => Promise<Response>;
  diagnosticConsent: boolean | undefined;
  setDiagnosticConsent: (enabled: boolean) => void;
  recordRenderError: (failure: unknown) => void;
};

const Context = createContext<SessionContext | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const current = useRef<Session | null>(null);
  useAttendancePushRegistration(session?.token);
  const { consent, setConsent, recordApiFailure, recordRenderError } = useDiagnostics(session?.employeeId, session?.token);

  const update = useCallback((next: Session | null) => {
    current.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const saved = await readSession();
        const parsed: Session | null = saved ? JSON.parse(saved) : null;
        if (active && parsed?.token && Date.parse(parsed.expiresAt) > Date.now()) update(parsed);
        else if (active && saved) await storeSession(null);
      } catch {
        if (active) update(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [update]);

  const clear = useCallback(async () => {
    update(null);
    await storeSession(null).catch(() => undefined);
  }, [update]);

  const authorized = useCallback(async (path: string, options?: ApiOptions) => {
    const active = current.current;
    if (!active) throw new ApiError('Silakan masuk kembali.', 401);
    try {
      return await request(path, options, active.token);
    } catch (error) {
      if (current.current === active) {
        if (error instanceof ApiError && error.status === 401) await clear();
        else recordApiFailure(active.employeeId, path, options?.method ?? 'GET', error);
      }
      throw error;
    }
  }, [clear, recordApiFailure]);

  const identify = useCallback((active: Session | null, value: unknown) => {
    if (!active || active.employeeId || current.current !== active) return;
    const id = (value as Envelope<EmployeeProfile> | null)?.data?.id;
    if (id) update({ ...active, employeeId: String(id) });
  }, [update]);

  const api = useCallback(async <T,>(path: string, options?: ApiOptions): Promise<T> => {
    const active = current.current;
    const response = await authorized(path, options);
    const result = await response.json();
    if (path === '/me') identify(active, result);
    return result;
  }, [authorized, identify]);

  useEffect(() => {
    if (!session || session.employeeId) return;
    const controller = new AbortController();
    void Promise.resolve().then(() => api('/me', { signal: controller.signal })).catch(() => undefined);
    return () => controller.abort();
  }, [api, session]);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await request('/auth/login', {
      method: 'POST',
      body: { email, password, device_name: `Presensi PPNPN (${Platform.OS})` },
    });
    const { data }: Login = await response.json();
    if (!data?.token || !data.expires_at) throw new Error('Sesi masuk dari server tidak valid.');
    const next = { token: data.token, expiresAt: data.expires_at, employeeId: data.user?.id ? String(data.user.id) : undefined };
    try {
      await storeSession(next);
    } catch {
      // A single in-memory session is available if storage is disabled.
    }
    update(next);
  }, [update]);

  const signOut = useCallback(async () => {
    try {
      await authorized('/auth/logout', { method: 'POST' });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
    }
    await clear();
  }, [authorized, clear]);

  const value = useMemo(() => ({ loading, signedIn: Boolean(session), signIn, signOut, api, authorized,
    diagnosticConsent: consent, setDiagnosticConsent: setConsent, recordRenderError,
  }), [loading, session, signIn, signOut, api, authorized, consent, setConsent, recordRenderError]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error('SessionProvider is required.');
  return session;
}
