import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Card, IconTile, QueryStatus, Screen, Tag, type Tone, useUi } from '@/components/ppnpn-ui';
import { ShiftSummary } from '@/components/schedule-card';
import { createThemeHook } from '@/lib/theme';
import { useApiQuery } from '@/hooks/use-api-query';
import { type Attendance, type AttendancePunch, type Envelope, mediaUrl } from '@/lib/api';
import { recordedShift } from '@/lib/attendance-shifts';
import { dateLabel, distanceMeters, duration } from '@/lib/format';

const statuses: Record<string, { label: string; tone: Tone }> = {
  on_time: { label: 'Tepat waktu', tone: 'green' },
  tl_1: { label: 'Terlambat (TL 1)', tone: 'gold' },
  tl_2: { label: 'Terlambat (TL 2)', tone: 'red' },
  psw_1: { label: 'Pulang sebelum waktunya (PSW 1)', tone: 'gold' },
  psw_2: { label: 'Pulang sebelum waktunya (PSW 2)', tone: 'red' },
  not_present: { label: 'Tidak hadir', tone: 'red' },
};

export default function AttendanceDetailScreen() {
  const { s } = useUi();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useApiQuery<Envelope<Attendance>>(`/attendances/${encodeURIComponent(id ?? '')}`);
  const record = query.data?.data;
  const absent = record?.status.check_in === 'not_present';
  const shift = record ? recordedShift(record) : undefined;
  return <Screen title="Detail presensi">
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(record)} retry={query.refresh} />
    {record && <>
      <Card><View style={s.spread}>
        <Text style={[s.section, s.flex]}>{dateLabel(record.date, 'long')}</Text>
        <Tag tone={absent ? 'red' : 'blue'}>{absent ? 'Tidak hadir' : record.is_overtime ? 'Lembur' : 'Reguler'}</Tag>
      </View>
      {!absent && record.work_duration_minutes != null && <Text style={s.body}>Durasi kerja {duration(record.work_duration_minutes)}</Text>}
      {shift && <ShiftSummary shift={shift} />}
      </Card>
      {!absent && <>
        <Punch title="Presensi datang" record={record} punch={record.check_in} status={record.status.check_in} minutes={record.status.check_in_minutes} />
        <Punch title="Presensi pulang" record={record} punch={record.check_out} status={record.status.check_out} minutes={record.status.check_out_minutes} outbound />
      </>}
    </>}
  </Screen>;
}

function Punch({ title, record, punch, status, minutes, outbound = false }: {
  title: string; record: Attendance; punch: AttendancePunch; status: string | null; minutes: number | null; outbound?: boolean;
}) {
  const { s } = useUi();
  const styles = useStyles();
  const { latitude, longitude } = punch;
  const { latitude: officeLat, longitude: officeLon } = record.schedule;
  const location = latitude != null && longitude != null;
  const distance = location && officeLat != null && officeLon != null
    ? Math.round(distanceMeters(Number(latitude), Number(longitude), Number(officeLat), Number(officeLon))) : undefined;
  const photo = mediaUrl(punch.photo_url);
  const state = status ? statuses[status] : undefined;
  return <Card>
    <View style={s.spread}>
      <View style={[s.row, s.flex]}><IconTile name={outbound ? 'log-out-outline' : 'log-in-outline'} /><Text style={[s.title, s.flex]}>{title}</Text></View>
      <Text style={styles.time}>{punch.time?.slice(0, 8) || '—:—'}</Text>
    </View>
    {state && <Tag tone={state.tone}>{state.label}{minutes != null && minutes > 0 ? ` · ${minutes} menit` : ''}</Tag>}
    {!punch.time && <Text style={s.body}>Belum tercatat</Text>}
    {location && <View style={s.stack}>
      <Text style={s.label}>Koordinat presensi</Text>
      <Text style={s.body}>{Number(latitude).toFixed(6)}, {Number(longitude).toFixed(6)}</Text>
      {distance !== undefined && <Text style={s.body}>{distance} m dari lokasi penugasan</Text>}
    </View>}
    {photo && <View style={s.stack}>
      <Text style={s.label}>Foto presensi</Text>
      <Image source={{ uri: photo }} contentFit="contain" cachePolicy="memory" style={styles.photo} accessibilityLabel={`Foto ${title.toLowerCase()}`} />
    </View>}
  </Card>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  time: { fontSize: 20, color: colors.blue, fontWeight: '800', fontVariant: ['tabular-nums'] },
  photo: { width: '100%', maxWidth: 315, height: 228, borderRadius: 12, backgroundColor: colors.bg },
}));
