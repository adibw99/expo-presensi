import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { uuid } from 'expo';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type DiagnosticReport = {
  report_id: string;
  device: string;
  error: string;
  occurred_at: string;
  log: string;
};

export type DiagnosticPreference = { enabled: boolean; reports: DiagnosticReport[] };

function storageKey(employeeId: string) {
  return `ppnpn.diagnostics.v1.${employeeId}`;
}

export function readDiagnosticPreference(employeeId: string): DiagnosticPreference {
  const key = storageKey(employeeId);
  try {
    const saved = Platform.OS === 'web' ? globalThis.localStorage?.getItem(key) : SecureStore.getItem(key);
    const value = saved ? JSON.parse(saved) : undefined;
    if (value?.enabled === true && Array.isArray(value.reports)) return { enabled: true, reports: value.reports.slice(-2) };
  } catch {
    // Consent defaults to off when local preferences cannot be read.
  }
  return { enabled: false, reports: [] };
}

export function writeDiagnosticPreference(employeeId: string, preference: DiagnosticPreference) {
  const key = storageKey(employeeId);
  const value = JSON.stringify(preference);
  if (Platform.OS === 'web') globalThis.localStorage.setItem(key, value);
  else SecureStore.setItem(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
}

export function diagnosticReport(error: string, log: string): DiagnosticReport {
  const brand = Device.brand ?? Device.manufacturer;
  const model = Device.modelName;
  const hardware = [brand, model].filter(Boolean).join(' ').trim() || 'Model perangkat tidak tersedia';
  const system = Platform.OS === 'web' ? 'Web' : [Device.osName ?? Platform.OS, Device.osVersion].filter(Boolean).join(' ');
  const version = Constants.expoConfig?.version ?? 'tidak diketahui';
  return {
    report_id: uuid.v4(),
    device: `${hardware.slice(0, 70)}, ${system.slice(0, 35)}, aplikasi ${version.slice(0, 18)}`,
    error,
    occurred_at: new Date().toISOString(),
    log,
  };
}

const routeGroups = new Set(['me', 'dashboard', 'schedule', 'attendances', 'attendance-confirmations', 'leave-requests', 'face-enrollment']);

export function diagnosticApiDetails(path: string, method: string, status: number) {
  const [, group, action] = path.split(/[/?#]/);
  if (!routeGroups.has(group) || (status !== 0 && (status < 500 || status > 599))) return;
  const punch = group === 'attendances' && ['check-in', 'check-out', 'not-present', 'recap'].includes(action);
  const subpath = punch || (group === 'me' && action === 'password') ? `/${action}` : '';
  const target = `/${group}${subpath}`;
  const response = status ? `HTTP ${status}` : 'tidak ada respons HTTP';
  return {
    error: status ? `Gangguan API (${response})` : 'Gangguan koneksi API',
    log: `Permintaan ${method} ${target}\nRespons ${response}`,
  };
}

export function diagnosticJsDetails(failure: unknown, fatal: boolean) {
  const kinds = ['Error', 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'URIError', 'AggregateError'];
  const error = failure instanceof Error ? failure : undefined;
  const kind = error && kinds.includes(error.name) ? error.name : 'Error';
  // Keep source positions only. Exception messages, URLs and stack arguments can contain employee data.
  const positions = Array.from((error?.stack ?? '').slice(0, 8000).matchAll(/\.(bundle|jsbundle|js|tsx?):(\d{1,9}):(\d{1,9})/g))
    .slice(0, 5).map(([, extension, line, column]) => `${extension}:${line}:${column}`);
  return {
    error: `${fatal ? 'Crash JavaScript' : 'Error JavaScript'} (${kind})`,
    log: positions.length ? `Stack JavaScript\n${positions.join('\n')}` : 'Posisi stack JavaScript tidak tersedia.',
  };
}
