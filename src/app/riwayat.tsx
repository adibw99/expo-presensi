import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Card, Empty, IconButton, Notice, PunchTimes, QueryStatus, Screen, useUi } from '@/components/ppnpn-ui';
import { ConfirmAttendanceButton, Disclosure, Pager, RecapStatus, RequestCard, Segments } from '@/components/records';
import { ShiftSummary } from '@/components/schedule-card';
import { useApiQuery } from '@/hooks/use-api-query';
import type { Attendance, Page, Recap } from '@/lib/api';
import { recordedShift } from '@/lib/attendance-shifts';
import { dateLabel, duration, monthLabel, shiftMonth, today } from '@/lib/format';

const options = [{ value: 'recap', label: 'Rekap bulanan' }, { value: 'logs', label: 'Catatan presensi' }] as const;
type Mode = typeof options[number]['value'];

export default function HistoryScreen() {
  const { month, notification } = useLocalSearchParams<{ month?: string; notification?: string }>();
  const currentMonth = today().slice(0, 7);
  const initialMonth = typeof month === 'string'
    && /^[1-9][0-9]{3}-(0[1-9]|1[0-2])$/.test(month)
    && month <= currentMonth ? month : currentMonth;
  return <HistoryContent key={notification ?? initialMonth} initialMonth={initialMonth} />;
}

function HistoryContent({ initialMonth }: { initialMonth: string }) {
  const { s } = useUi();
  const [month, setMonth] = useState(initialMonth);
  const [mode, setMode] = useState<Mode>('recap');
  return <Screen title="Riwayat presensi" tabs>
    <Segments options={options} selected={mode} onChange={setMode} />
    <Card><View style={s.spread}>
      <IconButton icon="chevron-back" label="Bulan sebelumnya" onPress={() => setMonth(shiftMonth(month, -1))} />
      <Text accessibilityRole="header" style={s.title}>{monthLabel(month)}</Text>
      <IconButton icon="chevron-forward" label="Bulan berikutnya" disabled={month >= today().slice(0, 7)} onPress={() => setMonth(shiftMonth(month, 1))} />
    </View></Card>
    {mode === 'recap' ? <MonthlyRecap month={month} /> : <AttendanceLogs key={month} month={month} />}
  </Screen>;
}

function MonthlyRecap({ month }: { month: string }) {
  const { s } = useUi();
  const query = useApiQuery<Recap>(`/attendances/recap?month=${month}`);
  const list = query.data;
  return <>
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(list)} retry={query.refresh} />
    {list && <>
      <Notice>Konfirmasi dapat diajukan hingga {list.meta.confirmation_limit_days} hari kalender setelah tanggal presensi.</Notice>
      {list.data.length === 0 && <Card><Empty title="Rekap belum tersedia" /></Card>}
      {list.data.map((day) => <Disclosure key={day.date} title={dateLabel(day.date, 'short')} summary={<RecapStatus label={day.status} color={day.status_color} />}>
        {day.shift && <ShiftSummary shift={day.shift} />}
        <PunchTimes start={day.check_in_time} end={day.check_out_time} />
        {day.face_review && <Notice tone={day.face_review.status === 'rejected' ? 'red' : 'gold'}>
          {day.face_review.action === 'check_out' ? 'Foto presensi pulang' : 'Foto presensi masuk'} {day.face_review.status === 'rejected' ? 'ditolak UPSDM.' : 'menunggu persetujuan UPSDM.'}
          {day.face_review.review_note && ` Catatan UPSDM · ${day.face_review.review_note}`}
        </Notice>}
        {day.work_duration_minutes != null && <Text style={s.body}>Durasi tercatat {duration(day.work_duration_minutes)}</Text>}
        {day.attendance_id && <Button label="Lihat detail presensi" variant="outline" icon="document-text-outline"
          onPress={() => router.push({ pathname: '/detail-presensi/[id]', params: { id: day.attendance_id! } })} />}
        {day.confirmation && <RequestCard record={day.confirmation} showDate={false} />}
        {day.can_confirm && <ConfirmAttendanceButton day={day} />}
        {day.confirmation_expired && <Text style={s.body}>Batas pengajuan konfirmasi sudah lewat.</Text>}
      </Disclosure>)}
    </>}
  </>;
}

function AttendanceLogs({ month }: { month: string }) {
  const [page, setPage] = useState(1);
  const next = new Date(`${shiftMonth(month, 1)}-01T12:00:00Z`);
  next.setUTCDate(0);
  const query = useApiQuery<Page<Attendance>>(`/attendances?from=${month}-01&to=${next.toISOString().slice(0, 10)}&per_page=15&page=${page}`);
  const list = query.data;
  return <>
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(list)} retry={query.refresh} />
    {list?.data.length === 0 && <Card><Empty title="Belum ada catatan presensi" /></Card>}
    {list?.data.map((record) => {
      const absent = record.status.check_in === 'not_present';
      const shift = recordedShift(record);
      const label = absent ? 'Tidak hadir' : record.is_overtime ? 'Lembur' : record.check_out.time ? 'Selesai' : 'Belum lengkap';
      return <Disclosure key={record.id} title={dateLabel(record.date, 'short')} summary={<RecapStatus label={label} color={absent ? 'danger' : 'info'} />}>
        {shift && <ShiftSummary shift={shift} />}
        <PunchTimes start={absent ? null : record.check_in.time} end={absent ? null : record.check_out.time} />
        <Button label="Lihat detail presensi" variant="outline" icon="document-text-outline"
          onPress={() => router.push({ pathname: '/detail-presensi/[id]', params: { id: record.id } })} />
      </Disclosure>;
    })}
    {list && <Pager current={list.current_page} last={list.last_page} setPage={setPage} />}
  </>;
}
