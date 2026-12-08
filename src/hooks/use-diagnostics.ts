import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { ApiError, request } from '@/lib/api';
import {
  type DiagnosticPreference, diagnosticApiDetails, diagnosticJsDetails, diagnosticReport,
  readDiagnosticPreference, writeDiagnosticPreference,
} from '@/lib/diagnostics';

type ErrorHandler = (error: unknown, fatal?: boolean) => void;
type NativeErrorUtils = { getGlobalHandler(): ErrorHandler; setGlobalHandler(handler: ErrorHandler): void };

type Controls = {
  employeeId: string;
  setEnabled: (enabled: boolean) => void;
  record: (error: string, log: string) => void;
};

function listenForErrors(capture: ErrorHandler) {
  if (Platform.OS === 'web') {
    const onError = (event: ErrorEvent) => capture(event.error, true);
    const onRejection = (event: PromiseRejectionEvent) => capture(event.reason);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }
  const utils = (globalThis as typeof globalThis & { ErrorUtils?: NativeErrorUtils }).ErrorUtils;
  if (!utils) return;
  const previous = utils.getGlobalHandler();
  const handler: ErrorHandler = (error, fatal) => {
    try { capture(error, fatal); } finally { previous(error, fatal); }
  };
  utils.setGlobalHandler(handler);
  return () => { if (utils.getGlobalHandler() === handler) utils.setGlobalHandler(previous); };
}

export function useDiagnostics(employeeId: string | undefined, token: string | undefined) {
  const controls = useRef<Controls | null>(null);
  const [selection, setSelection] = useState<{ employeeId: string; enabled: boolean }>();

  useEffect(() => {
    if (!employeeId || !token) return;
    const preference = readDiagnosticPreference(employeeId);
    const accountId = employeeId;
    const accessToken = token;
    let active = true;
    let sending: AbortController | undefined;
    let recent: { signature: string; time: number } | undefined;

    function store(next: DiagnosticPreference = preference) {
      writeDiagnosticPreference(accountId, next);
    }

    function persistQueue() {
      try { store(); } catch { /* Keep the queue in memory if the device cannot persist it. */ }
    }

    async function flush() {
      if (!active || sending || !preference.enabled || !preference.reports.length) return;
      const controller = new AbortController();
      sending = controller;
      try {
        while (active && preference.enabled && !controller.signal.aborted) {
          const report = preference.reports[0];
          if (!report) break;
          try {
            await request('/crash-reports', { method: 'POST', body: report, signal: controller.signal }, accessToken);
          } catch (failure) {
            if (!(failure instanceof ApiError) || failure.status !== 422 || controller.signal.aborted) break;
          }
          if (active && !controller.signal.aborted) {
            preference.reports = preference.reports.filter((entry) => entry.report_id !== report.report_id);
            persistQueue();
          }
        }
      } finally {
        sending = undefined;
      }
    }

    function record(error: string, log: string) {
      if (!active || !preference.enabled) return;
      const signature = `${error}\n${log}`;
      const time = Date.now();
      if (recent?.signature === signature && time - recent.time < 30_000) return;
      recent = { signature, time };
      try {
        preference.reports = [...preference.reports, diagnosticReport(error, log)].slice(-2);
        persistQueue();
        void flush();
      } catch { /* Diagnostics must never interrupt an app action or the original error handler. */ }
    }

    controls.current = { employeeId: accountId, record, setEnabled(enabled) {
      const reports = enabled ? preference.reports : [];
      store({ enabled, reports });
      preference.enabled = enabled;
      preference.reports = reports;
      if (!enabled) { sending?.abort(); recent = undefined; }
      setSelection({ employeeId: accountId, enabled });
      if (enabled) void flush();
    } };
    queueMicrotask(() => { if (active) setSelection({ employeeId: accountId, enabled: preference.enabled }); });
    const remove = listenForErrors((failure, fatal) => {
      if (!preference.enabled) return;
      const details = diagnosticJsDetails(failure, fatal === true);
      record(details.error, details.log);
    });
    const resume = AppState.addEventListener('change', (state) => { if (state === 'active') void flush(); });
    void flush();
    return () => {
      active = false;
      controls.current = null;
      sending?.abort();
      remove?.();
      resume.remove();
    };
  }, [employeeId, token]);

  const setConsent = useCallback((enabled: boolean) => {
    const current = controls.current;
    if (!current || current.employeeId !== employeeId) throw new Error('Pengaturan laporan belum siap.');
    current.setEnabled(enabled);
  }, [employeeId]);

  const recordApiFailure = useCallback((accountId: string | undefined, path: string, method: string, failure: unknown) => {
    const current = controls.current;
    if (!current || current.employeeId !== accountId || !(failure instanceof ApiError)) return;
    const details = diagnosticApiDetails(path, method, failure.status);
    if (details) current.record(details.error, details.log);
  }, []);

  const recordRenderError = useCallback((failure: unknown) => {
    const details = diagnosticJsDetails(failure, true);
    controls.current?.record(details.error, details.log);
  }, []);

  return { consent: employeeId && selection?.employeeId === employeeId ? selection.enabled : undefined, setConsent, recordApiFailure, recordRenderError };
}
