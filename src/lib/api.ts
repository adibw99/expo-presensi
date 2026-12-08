import { File as LocalFile } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';

const localHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
export const apiUrl = (process.env.EXPO_PUBLIC_API_URL || `http://${localHost}:8000/api/v1`).replace(/\/+$/, '');

export type Envelope<T> = { data: T; message?: string };
export type Page<T> = Envelope<T[]> & { current_page: number; last_page: number; total: number };

export type AccountNotification = {
  id: string;
  title: string | null;
  body: string | null;
  created_at: string | null;
  read_at: string | null;
};

export type NotificationPage = Page<AccountNotification> & { unread_count: number; has_notifications: boolean };

export type Employee = {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  is_camera_enabled: boolean;
  face_verification_required?: boolean;
};

export type EmployeeProfile = Employee & { nik?: string | null; address?: string | null };

export type FaceEnrollment = {
  enabled: boolean;
  can_submit?: boolean;
  required: boolean;
  status: 'unregistered' | 'pending' | 'approved' | 'rejected';
  submitted_at: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  photo_url: string | null;
};

export type ShiftSnapshot = {
  id: string | null;
  name: string | null;
  start_time: string | null;
  end_time: string | null;
  crosses_midnight: boolean;
};

export type ScheduleShift = ShiftSnapshot & {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  work_days?: number[];
  is_primary?: boolean;
  is_working_today?: boolean;
};

export type Schedule = {
  id: string;
  is_wfa: boolean;
  shift: ScheduleShift | null;
  shifts?: ScheduleShift[];
  working_shift_ids?: string[];
  office: { id: string; name: string; latitude: number; longitude: number; radius_meters: number };
};

export type AttendancePunch = {
  time: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  photo_url: string | null;
};

export type Attendance = {
  id: string;
  date: string;
  is_overtime: boolean;
  shift?: ShiftSnapshot | null;
  check_in: AttendancePunch;
  check_out: AttendancePunch;
  schedule: { start_time: string | null; end_time: string | null; latitude: number | string | null; longitude: number | string | null };
  status: { check_in: string | null; check_in_minutes: number | null; check_out: string | null; check_out_minutes: number | null };
  work_duration_minutes: number | null;
};

export type AttendanceFaceReview = {
  id: string;
  date: string;
  action: 'check_in' | 'check_out';
  status: 'retry' | 'pending';
  attempts: number;
  attempts_remaining: number;
  submitted_at: string | null;
};

export type Dashboard = {
  user: Employee;
  schedule: Schedule | null;
  today_attendance: Attendance | null;
  is_workday: boolean;
  continuing_previous_shift: boolean;
  leave_status: string | null;
  pending_face_review?: AttendanceFaceReview | null;
  next_action: 'check_in' | 'check_out' | 'completed';
  can_start_overtime: boolean;
  can_mark_not_present: boolean;
};

export type RequestRecord = {
  id: string;
  date: string;
  end_date: string | null;
  request_type: string;
  request_type_label: string;
  requested_start_time: string | null;
  requested_end_time: string | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  status_label: string;
  review_note: string | null;
  reviewed_at: string | null;
  evidence_url: string | null;
};

export type RecapDay = {
  date: string;
  attendance_id: string | null;
  shift?: ShiftSnapshot | null;
  check_in_time: string | null;
  check_out_time: string | null;
  check_in_status: string | null;
  check_out_status: string | null;
  status: string;
  status_color: string;
  is_overtime: boolean;
  work_duration_minutes: number | null;
  can_confirm: boolean;
  confirmation_expired: boolean;
  confirmation: RequestRecord | null;
  face_review?: (Pick<AttendanceFaceReview, 'id' | 'action'> & {
    status: 'pending' | 'rejected';
    review_note: string | null;
  }) | null;
};

export type Recap = Envelope<RecapDay[]> & { meta: { month: string; confirmation_limit_days: number } };
export type Login = Envelope<{ token: string; expires_at: string; user: Employee }>;

export type ApiOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: FormData | Record<string, string | null>;
  signal?: AbortSignal;
};

export type Upload = { uri: string; name: string; type: string; file?: File };

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly validationFields: string[] = [], readonly data?: unknown) {
    super(message);
  }
}

export async function request(path: string, options: ApiOptions = {}, token?: string | null) {
  const { method = 'GET', body, signal } = options;
  const headers = new Headers({ Accept: 'application/json' });
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const multipart = body instanceof FormData;
  const json = body && !multipart;
  if (json) headers.set('Content-Type', 'application/json');
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort);
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 25000);
  try {
    const transport = Platform.OS !== 'web' && (method === 'GET' || multipart) ? expoFetch : fetch;
    const response = await transport(`${apiUrl}${path}`, {
      method,
      headers,
      body: json ? JSON.stringify(body) : (body as FormData | undefined),
      signal: controller.signal,
    });
    if (response.ok) return response;
    if (response.status === 429) throw new ApiError('Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.', 429);
    const error = await response.json().catch(() => null);
    const messages = Object.values(error?.errors ?? {}).flat().filter((value) => typeof value === 'string');
    let message = messages.join('\n') || error?.message || `Server mengembalikan status ${response.status}.`;
    if (typeof error?.distance_meters === 'number' && typeof error.allowed_radius_meters === 'number') {
      message += ` Jarak ${error.distance_meters} m, batas ${error.allowed_radius_meters} m.`;
    }
    throw new ApiError(message, response.status, Object.keys(error?.errors ?? {}), error?.data);
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) throw error;
    const message = controller.signal.aborted ? 'Server terlalu lama merespons. Coba lagi.'
      : multipart ? 'Tidak ada respons dari server saat mengunggah berkas. Periksa koneksi ke server.'
      : 'Server presensi tidak dapat dijangkau. Periksa koneksi dan alamat API.';
    throw new ApiError(message, 0);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export function appendUpload(body: FormData, field: string, upload: Upload) {
  if (upload.file) {
    body.append(field, upload.file, upload.name);
    return;
  }
  // Expo Fetch reads the local file bytes and uses this name and MIME type for the multipart part.
  body.append(field, {
    name: upload.name,
    type: upload.type,
    async bytes() {
      try {
        return await new LocalFile(upload.uri).bytes();
      } catch {
        throw new ApiError('Berkas tidak dapat dibaca. Silakan ambil atau pilih ulang.', 0);
      }
    },
  } as unknown as Blob);
}

export function mediaUrl(value: string | null | undefined) {
  if (!value) return undefined;
  const origin = apiUrl.match(/^https?:\/\/[^/]+/)?.[0];
  if (value.startsWith('/') && !value.startsWith('//')) return origin ? origin + value : undefined;
  if (!/^https?:\/\//i.test(value)) return undefined;
  return origin ? value.replace(/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?=\/|$)/i, origin) : value;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Terjadi kendala. Coba lagi.';
}
