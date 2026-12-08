import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Card, Empty, IconButton, Notice, PunchTimes, QueryStatus, Screen, Section, useUi } from '@/components/ppnpn-ui';
import { ConfirmAttendanceButton, Disclosure, Pager, RecapStatus, RequestCard, Segments } from '@/components/records';
import { useApiQuery } from '@/hooks/use-api-query';
import type { Page, Recap, RequestRecord } from '@/lib/api';
import { dateLabel, monthLabel, shiftMonth, today } from '@/lib/format';

const choices = [{ value: 'cuti', label: 'Cuti dan izin' }, { value: 'konfirmasi', label: 'Konfirmasi presensi' }] as const;

export default function RequestsScreen() {
  const { jenis } = useLocalSearchParams<{ jenis?: string }>();
  const selected = jenis === 'konfirmasi' ? 'konfirmasi' : 'cuti';
  return <Screen title="Pengajuan" tabs>
    <Segments options={choices} selected={selected} onChange={(value) => router.setParams({ jenis: value })} />
    {selected === 'cuti' ? <LeaveRequests /> : <Confirmations />}
  </Screen>;
}

function LeaveRequests() {
  const { s } = useUi();
  const [page, setPage] = useState(1);
  const query = useApiQuery<Page<RequestRecord>>(`/leave-requests?per_page=10&page=${page}`);
  const list = query.data;
  return <>
    <Card>
      <Text style={s.section}>Cuti dan izin pegawai</Text>
      <Text style={s.body}>Ajukan cuti, sakit, izin, atau ketidakhadiran karena alasan penting.</Text>
      <Button label="Buat pengajuan" icon="add" onPress={() => router.push({ pathname: '/form-pengajuan', params: { jenis: 'cuti' } })} />
    </Card>
    <Section title="Riwayat pengajuan" side={<IconButton icon="refresh-outline" label="Perbarui pengajuan" onPress={query.refresh} disabled={query.pending} />} />
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(list)} retry={query.refresh} />
    {list?.data.length === 0 && <Card><Empty title="Belum ada pengajuan" icon="documents-outline" /></Card>}
    {list?.data.map((record) => <RequestCard key={record.id} record={record} />)}
    {list && <Pager current={list.current_page} last={list.last_page} setPage={setPage} />}
  </>;
}

function Confirmations() {
  const { s } = useUi();
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const query = useApiQuery<Recap>(`/attendances/recap?month=${month}`);
  const list = query.data;
  const days = list?.data.filter((day) => day.can_confirm || day.confirmation_expired || (day.confirmation && ['permission', 'forgotten'].includes(day.confirmation.request_type)));
  return <>
    <Card>
      <Text style={s.section}>Konfirmasi presensi</Text>
      <Text style={s.body}>Ajukan izin TL/PSW/tidak masuk kerja atau laporkan lupa absen dari tanggal yang tersedia.</Text>
      <View style={s.spread}>
        <IconButton icon="chevron-back" label="Bulan sebelumnya" onPress={() => setMonth(shiftMonth(month, -1))} />
        <Text style={s.label}>{monthLabel(month)}</Text>
        <IconButton icon="chevron-forward" label="Bulan berikutnya" disabled={month >= today().slice(0, 7)} onPress={() => setMonth(shiftMonth(month, 1))} />
      </View>
    </Card>
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(list)} retry={query.refresh} />
    {list && <Notice>Batas pengajuan {list.meta.confirmation_limit_days} hari kalender setelah tanggal presensi.</Notice>}
    {days?.length === 0 && <Card><Empty title="Belum ada tanggal untuk dikonfirmasi" description="Tanggal yang memenuhi syarat akan muncul di sini." icon="clipboard-outline" /></Card>}
    {days?.map((day) => {
      const attendanceRequest = day.confirmation && ['permission', 'forgotten'].includes(day.confirmation.request_type) ? day.confirmation : null;
      return <Disclosure key={day.date} title={dateLabel(day.date, 'short')}
        summary={attendanceRequest ? <RecapStatus label={attendanceRequest.status_label} color={attendanceRequest.status === 'approved' ? 'success' : attendanceRequest.status === 'rejected' ? 'danger' : 'warning'} />
          : <RecapStatus label={day.can_confirm ? 'Dapat dikonfirmasi' : 'Batas pengajuan lewat'} color={day.can_confirm ? 'info' : 'gray'} />}>
        <PunchTimes start={day.check_in_time} end={day.check_out_time} />
        {attendanceRequest && <RequestCard record={attendanceRequest} showDate={false} />}
        {day.can_confirm && <ConfirmAttendanceButton day={day} />}
      </Disclosure>;
    })}
  </>;
}
