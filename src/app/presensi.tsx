import { Image } from 'expo-image';
import type { LocationObject } from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Icon, IconButton, Notice, PunchTimes, QueryStatus, Screen, Tag, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { ScheduleCard } from '@/components/schedule-card';
import { SelfieCamera } from '@/components/selfie-camera';
import { useApiQuery } from '@/hooks/use-api-query';
import { useAttendanceFaceMatch } from '@/hooks/use-attendance-face-match';
import { ApiError, appendUpload, type Attendance, type AttendanceFaceReview, type Dashboard, type Envelope, errorMessage, type Upload } from '@/lib/api';
import { assertAttendancePhotoSize, prepareAttendancePhoto } from '@/lib/attendance-photo';
import { recordedShift, workingShifts } from '@/lib/attendance-shifts';
import { clock, dateLabel, distanceMeters, today } from '@/lib/format';
import { getCurrentLocation, getLocationAddress } from '@/lib/location';
import { useSession } from '@/lib/session';

function faceRetryAttempts(failure: unknown) {
  if (!(failure instanceof ApiError) || failure.status !== 422) return undefined;
  const data = failure.data;
  if (typeof data !== 'object' || !data || !('status' in data) || data.status !== 'retry') return undefined;
  if ('attempts_remaining' in data && typeof data.attempts_remaining === 'number') return data.attempts_remaining;
}

export default function AttendanceScreen() {
  const { colors, s } = useUi();
  const styles = useStyles();
  const query = useApiQuery<Envelope<Dashboard>>('/dashboard');
  const { api } = useSession();
  const [position, setPosition] = useState<LocationObject>();
  const [locationAddress, setLocationAddress] = useState<{ position: LocationObject; address: string }>();
  const [photo, setPhoto] = useState<Upload>();
  const [shiftChoice, setShiftChoice] = useState<{ scope: string; id: string }>();
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState<'location' | 'attendance' | 'absent'>();
  const [confirmAbsent, setConfirmAbsent] = useState(false);
  const [error, setError] = useState('');
  const [attemptsRemaining, setAttemptsRemaining] = useState<number>();
  const [enrollmentError, setEnrollmentError] = useState(false);
  const [success, setSuccess] = useState('');
  const inProgress = useRef(false);

  useEffect(() => {
    const uri = photo?.uri;
    if (Platform.OS === 'web' && uri?.startsWith('blob:')) return () => URL.revokeObjectURL(uri);
  }, [photo?.uri]);

  useEffect(() => {
    if (!position) return;
    let active = true;
    void getLocationAddress(position.coords).then((address) => {
      if (active && address) setLocationAddress({ position, address });
    });
    return () => { active = false; };
  }, [position]);

  const dashboard = query.data?.data;
  const schedule = dashboard?.schedule;
  const record = dashboard?.today_attendance;
  const pendingReview = dashboard?.pending_face_review;
  const absent = record?.status.check_in === 'not_present';
  const overtime = dashboard?.can_start_overtime === true;
  const next = dashboard?.next_action;
  const regularCheckIn = next === 'check_in' && !overtime;
  const shiftOptions = schedule && regularCheckIn ? workingShifts(schedule) : [];
  const shiftScope = `${dashboard?.user.id}:${schedule?.id}:${today()}`;
  const choice = shiftChoice?.scope === shiftScope ? shiftChoice.id : undefined;
  const checkInShift = shiftOptions.find((item) => item.id === choice)
    ?? shiftOptions.find((item) => item.id === schedule?.shift?.id)
    ?? shiftOptions[0];
  const displayShift = record?.check_in.time ? recordedShift(record) ?? null
    : overtime || absent || pendingReview ? null : regularCheckIn ? checkInShift ?? null : schedule?.shift;
  const faceRequired = dashboard?.user.face_verification_required === true;
  const requiresPhoto = dashboard?.user.is_camera_enabled === true || faceRequired || attemptsRemaining !== undefined;
  const canPunch = !pendingReview && Boolean(schedule) && Boolean(overtime || checkInShift || next === 'check_out');
  const faceMatch = useAttendanceFaceMatch(canPunch && faceRequired, photo?.uri, dashboard?.user.id);
  const canMarkAbsent = !pendingReview && dashboard?.can_mark_not_present;
  const coordinates = position?.coords;
  const address = locationAddress?.position === position ? locationAddress?.address : undefined;
  const distance = coordinates && schedule ? distanceMeters(coordinates.latitude, coordinates.longitude, schedule.office.latitude, schedule.office.longitude) : undefined;
  const outside = distance !== undefined && schedule && distance > schedule.office.radius_meters;
  const action = overtime ? 'Mulai presensi lembur' : next === 'check_out' ? 'Presensi pulang' : 'Presensi masuk';
  const status = pendingReview ? 'Menunggu persetujuan UPSDM' : dashboard?.leave_status ?? (absent ? 'Tidak hadir' : record?.is_overtime ? 'Lembur' :
    overtime ? 'Hari libur · Lembur tersedia' : next === 'check_out' ? 'Menunggu presensi pulang' :
    !dashboard?.is_workday ? 'Hari libur' : next === 'completed' ? 'Presensi selesai' : 'Menunggu presensi masuk');

  async function refreshLocation() {
    if (inProgress.current) return;
    inProgress.current = true;
    setBusy('location');
    setError('');
    setEnrollmentError(false);
    setPosition(undefined);
    try {
      setPosition(await getCurrentLocation());
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      inProgress.current = false;
      setBusy(undefined);
    }
  }

  async function submit(notPresent = false) {
    if (inProgress.current || !dashboard) return;
    if (notPresent ? !canMarkAbsent : !canPunch || faceMatch === 'checking') return;
    if (!notPresent && requiresPhoto && !photo) {
      setCamera(true);
      return;
    }
    inProgress.current = true;
    setBusy(notPresent ? 'absent' : 'attendance');
    setError('');
    setEnrollmentError(false);
    setSuccess('');
    try {
      let body: FormData | undefined;
      if (!notPresent) {
        setPosition(undefined);
        const fix = await getCurrentLocation();
        setPosition(fix);
        body = new FormData();
        body.append('latitude', String(fix.coords.latitude));
        body.append('longitude', String(fix.coords.longitude));
        if (fix.mocked === false) body.append('mocked', '0');
        if (overtime) body.append('is_overtime', '1');
        if (checkInShift) body.append('shift_id', checkInShift.id);
        if (photo) {
          assertAttendancePhotoSize(photo);
          appendUpload(body, 'photo', photo);
        }
      }
      const path = notPresent ? 'not-present' : next === 'check_out' ? 'check-out' : 'check-in';
      const result = await api<Envelope<Attendance | AttendanceFaceReview>>(`/attendances/${path}`, { method: 'POST', body });
      if (result.data?.status === 'pending') {
        const review = result.data;
        query.updateData((previous) => ({ ...previous, data: { ...previous.data, pending_face_review: review } }));
      } else {
        setSuccess(result.message ?? 'Presensi berhasil dicatat.');
      }
      setAttemptsRemaining(undefined);
      setConfirmAbsent(false);
      setPhoto(undefined);
      setShiftChoice(undefined);
      await query.refresh();
    } catch (failure) {
      const remaining = faceRetryAttempts(failure);
      if (remaining !== undefined) {
        setAttemptsRemaining(remaining);
        setPhoto(undefined);
        setError('Wajah belum cocok. Ambil foto ulang.');
      } else {
        setError(errorMessage(failure));
        setEnrollmentError(failure instanceof ApiError && failure.validationFields.includes('face_enrollment'));
        if (failure instanceof ApiError && failure.validationFields.includes('shift_id')) {
          setShiftChoice(undefined);
          await query.refresh();
        }
      }
    } finally {
      inProgress.current = false;
      setBusy(undefined);
    }
  }

  return <Screen title="Presensi" tabs
    action={<IconButton icon="time-outline" label="Riwayat presensi" onPress={() => router.navigate('/riwayat')} />}
    refresh={query.refresh} refreshing={query.pending && Boolean(dashboard)}>
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(dashboard)} retry={query.refresh} />
    {dashboard && <>
      <View style={styles.clockCard}>
        <AttendanceClock mode={schedule ? (schedule.is_wfa ? 'WFA' : 'WFO') : undefined} />
        <Text style={styles.date}>{status}</Text>
        <PunchTimes inverse start={absent ? null : record?.check_in.time} end={absent ? null : record?.check_out.time} />
        {dashboard.continuing_previous_shift && record && <Text style={styles.date}>Sesi ini dimulai {dateLabel(record.date)}.</Text>}
      </View>
      <ScheduleCard schedule={schedule ?? null} shift={displayShift} selection={canPunch && regularCheckIn ? {
        options: shiftOptions, disabled: Boolean(busy) || query.pending || Boolean(query.error),
        select: (id) => setShiftChoice({ scope: shiftScope, id }),
      } : undefined} />
      {pendingReview && <Card>
        <Text style={s.title}>{pendingReview.action === 'check_out' ? 'Presensi pulang' : 'Presensi masuk'} sedang ditinjau</Text>
        <Text style={s.body}>{pendingReview.submitted_at && `Diajukan pukul ${clock(new Date(pendingReview.submitted_at))} WIB. `}
          Jika disetujui UPSDM, jam presensi mengikuti waktu pengajuan.</Text>
        <Button label="Perbarui status" icon="refresh-outline" variant="outline" busy={query.pending} onPress={query.refresh} />
      </Card>}
      {canPunch && <Card>
        <View style={s.spread}>
          <View style={[s.row, s.flex]}><Icon name="locate-outline" color={colors.blue} /><Text style={s.title}>Lokasi perangkat</Text></View>
          <IconButton icon="refresh-outline" label="Ambil ulang lokasi" onPress={() => void refreshLocation()} disabled={Boolean(busy)} />
        </View>
        {coordinates ? <View style={s.stack} accessibilityLiveRegion="polite">
          <Text style={s.body}>{address ?? `Koordinat ${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)}`}</Text>
          {distance !== undefined && Number.isFinite(distance) && <Tag tone={schedule?.is_wfa ? 'blue' : outside ? 'red' : 'green'}>
            {schedule?.is_wfa ? '' : `${outside ? 'Di luar area' : 'Di dalam area'} · `}{Math.round(distance)} m dari kantor
          </Tag>}
        </View> : <Text style={s.body} accessibilityLiveRegion="polite">
          {busy === 'location' || busy === 'attendance' ? 'Mencari lokasi perangkat…' : 'Gunakan lokasi perangkat saat melakukan presensi.'}
        </Text>}
        {photo && <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" accessibilityLabel="Foto presensi yang diambil" />}
        {faceMatch === 'checking' && <Notice tone="blue">Mencocokkan wajah di perangkat…</Notice>}
        {faceMatch === 'match' && <Notice tone="green">Wajah cocok pada pemeriksaan perangkat.</Notice>}
        {faceMatch === 'mismatch' && <Notice tone="gold">Wajah belum cocok di perangkat. Ambil ulang foto atau kirim untuk diperiksa server.</Notice>}
        {faceMatch === 'invalid_photo' && <Notice tone="gold">Pastikan satu wajah terlihat jelas dan menghadap kamera.</Notice>}
        {(faceMatch === 'invalid_reference' || faceMatch === 'unavailable') && <Notice tone="gold">
          Pemeriksaan di perangkat tidak tersedia. Foto tetap dapat diperiksa oleh server.
        </Notice>}
        <Button label={photo ? 'Ambil ulang foto' : requiresPhoto ? 'Ambil foto wajib' : 'Ambil foto (opsional)'}
          icon="camera-outline" variant="outline" onPress={() => setCamera(true)} disabled={Boolean(busy)} />
        {error ? <Notice tone="red">{error}</Notice> : null}
        {attemptsRemaining !== undefined && <Notice tone="gold">Sisa percobaan {attemptsRemaining}. Jika foto ketiga tidak cocok, foto dikirim untuk ditinjau UPSDM.</Notice>}
        {enrollmentError && dashboard.user.face_verification_required === true && <Button label="Buka Face Recognition" icon="scan-outline" variant="outline" onPress={() => router.push('/face-recognition')} />}
        {success ? <Notice tone="green">{success}</Notice> : null}
        <Button label={action} icon={next === 'check_out' ? 'log-out-outline' : 'log-in-outline'}
          busy={busy === 'attendance'} disabled={faceMatch === 'checking' || Boolean(busy && busy !== 'attendance') || query.pending || Boolean(query.error)}
          onPress={() => void submit()} />
      </Card>}
      {!canPunch && error ? <Notice tone="red">{error}</Notice> : null}
      {!canPunch && success ? <Notice tone="green">{success}</Notice> : null}
      {canMarkAbsent && (confirmAbsent ? <Card>
        <Text style={s.title}>Tandai tidak hadir hari ini?</Text>
        <Text style={s.body}>Status ini akan disimpan ke riwayat presensi.</Text>
        <Button label="Ya, tandai tidak hadir" variant="danger" busy={busy === 'absent'}
          disabled={Boolean(busy && busy !== 'absent') || query.pending || Boolean(query.error)} onPress={() => void submit(true)} />
        <Button label="Batal" variant="outline" disabled={Boolean(busy)} onPress={() => setConfirmAbsent(false)} />
      </Card> : <Button label="Tandai tidak hadir" variant="danger" disabled={Boolean(busy)} onPress={() => setConfirmAbsent(true)} />)}
    </>}
    <Button label="Kendala presensi? Ambil foto" icon="camera-outline" variant="outline" disabled={Boolean(busy)} onPress={() => router.push('/foto-manual')} />
    <SelfieCamera open={camera} preparePhoto={prepareAttendancePhoto} onClose={() => setCamera(false)}
      onCapture={(file) => { setPhoto(file); setCamera(false); void refreshLocation(); }} />
  </Screen>;
}

function AttendanceClock({ mode }: { mode?: 'WFA' | 'WFO' }) {
  const { colors, s } = useUi();
  const styles = useStyles();
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []));
  return <>
    <View style={s.spread}>
      <View style={[s.row, s.flex]}><Icon name="calendar-outline" size={17} color={colors.goldOnBlue} /><Text style={styles.date}>{dateLabel(today(now), 'long')}</Text></View>
      {mode && <Tag tone="gold">{mode}</Tag>}
    </View>
    <View style={s.row}><Text style={styles.clock}>{clock(now)}</Text><Text style={styles.wib}>WIB</Text></View>
  </>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  clockCard: { padding: 17, backgroundColor: colors.mediumBlue, borderRadius: 21, gap: 10 },
  date: { color: colors.onBlueMuted, fontSize: 14, fontWeight: '700', flexShrink: 1 },
  clock: { color: colors.onBlue, fontSize: 40, fontWeight: '800', letterSpacing: 0.4, fontVariant: ['tabular-nums'] },
  wib: { color: colors.goldOnBlue, fontSize: 14, fontWeight: '800' },
  photo: { width: 110, height: 108, borderRadius: 13, backgroundColor: colors.sky },
}));
