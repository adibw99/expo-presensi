import { router, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { GalleryIcon, type GalleryIconName } from '@/components/gallery-artwork';
import { Avatar, Button, Card, Icon, IconButton, PunchTimes, QueryStatus, Screen, Section, Tag, useUi } from '@/components/ppnpn-ui';
import { ScheduleWorkDays, ShiftSummary } from '@/components/schedule-card';
import { useApiQuery } from '@/hooks/use-api-query';
import type { Dashboard, Envelope, NotificationPage, Schedule } from '@/lib/api';
import { assignedShifts, recordedShift, workingShifts } from '@/lib/attendance-shifts';
import { dateLabel, timeLabel, today } from '@/lib/format';
import { showLocalNotification } from '@/lib/local-notifications';
import { createThemeHook } from '@/lib/theme';

const services: { title: string; subtitle: string; icon: GalleryIconName; background: 'artwork' | 'artworkMint' | 'artworkCream'; href: Href }[] = [
  { title: 'Jadwal kerja', subtitle: 'Shift dan lokasi', icon: 'calendar', background: 'artwork', href: '/jadwal' },
  { title: 'Riwayat presensi', subtitle: 'Rekap dan detail', icon: 'clock', background: 'artworkMint', href: '/riwayat' },
  { title: 'Konfirmasi presensi', subtitle: 'Izin atau lupa absen', icon: 'confirmation', background: 'artworkCream', href: { pathname: '/pengajuan', params: { jenis: 'konfirmasi' } } },
  { title: 'Pengajuan cuti', subtitle: 'Cuti, sakit, dan izin', icon: 'folder', background: 'artwork', href: '/pengajuan' },
];

export default function HomeScreen() {
  const { colors, s } = useUi();
  const styles = useStyles();
  const wide = useWindowDimensions().width >= 720;
  const query = useApiQuery<Envelope<Dashboard>>('/dashboard');
  const notifications = useApiQuery<NotificationPage>('/notifications?per_page=1', { refreshOnResume: true });
  const latestUnread = notifications.data?.data[0];
  const latestKey = notifications.data && (latestUnread ? `${latestUnread.created_at ?? ''}/${latestUnread.id}` : '');
  const lastNotification = useRef<string>(undefined);

  useEffect(() => {
    if (latestKey === undefined) return;
    const previous = lastNotification.current;
    if (previous !== undefined && latestKey <= previous) return;
    lastNotification.current = latestKey;
    if (previous !== undefined) void showLocalNotification().catch(() => undefined);
  }, [latestKey]);

  const dashboard = query.data?.data;
  const attendance = dashboard?.today_attendance;
  const activeShift = attendance ? recordedShift(attendance) : undefined;
  const schedule = dashboard?.schedule;
  const pendingReview = dashboard?.pending_face_review;
  const absent = attendance?.status.check_in === 'not_present';
  const status = pendingReview ? 'Menunggu persetujuan UPSDM' : dashboard?.leave_status ?? (absent ? 'Tidak hadir' : attendance?.is_overtime ? 'Lembur' :
    dashboard?.next_action === 'check_out' ? 'Menunggu presensi pulang' : !dashboard?.is_workday ? 'Hari libur' :
    dashboard?.next_action === 'completed' ? 'Presensi selesai' : 'Menunggu presensi masuk');
  const action = pendingReview ? 'Lihat status presensi' : dashboard?.can_start_overtime ? 'Presensi lembur' :
    dashboard?.next_action === 'check_in' && schedule && workingShifts(schedule).length ? 'Presensi masuk' :
    dashboard?.next_action === 'check_out' && schedule ? 'Presensi pulang' : 'Lihat presensi';
  return <Screen tabs refresh={() => void Promise.all([query.refresh(), notifications.refresh()])}
    refreshing={Boolean(dashboard) && (query.pending || notifications.pending)}
    action={<HomeHeaderActions user={dashboard?.user} unread={notifications.data?.unread_count ?? 0} />}>
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(dashboard)} retry={query.refresh} />
    {dashboard && <>
      <View style={s.stack}>
        <View style={s.row}><Icon name="calendar-clear-outline" size={16} color={colors.blue} /><Text style={styles.date}>{dateLabel(today(), 'long')}</Text></View>
        <Text style={s.headline} accessibilityRole="header">Halo, {dashboard.user.name}</Text>
      </View>
      <View style={[styles.grid, wide && styles.wideGrid]}>
        <View style={[styles.hero, wide && { flex: 1.3 }]}>
          <View style={s.stack}>
            <Text style={styles.heroLabel}>Presensi hari ini</Text>
            <Text style={styles.heroStatus}>{status}</Text>
            {schedule && <Tag tone="gold">{schedule.is_wfa ? 'WFA' : 'WFO'}</Tag>}
            {activeShift && <Text style={styles.heroLabel}>{activeShift.name ?? 'Shift tercatat'} · {timeLabel(activeShift.start_time)}–{timeLabel(activeShift.end_time)} WIB</Text>}
          </View>
          <PunchTimes inverse start={absent ? null : attendance?.check_in.time} end={absent ? null : attendance?.check_out.time} />
          <Button label={action} icon="arrow-forward" variant="gold" onPress={() => router.navigate('/presensi')} />
        </View>
        {wide && <View style={s.flex}><ScheduleSummary schedule={schedule ?? null} /></View>}
      </View>
    </>}
    <Section title="Layanan pegawai" />
    <View style={styles.services}>{services.map((item) => (
      <Pressable key={item.title} accessibilityRole="button" accessibilityLabel={item.title} onPress={() => router.push(item.href)}
        style={({ pressed }) => [styles.service, wide && styles.wideService, pressed && { backgroundColor: colors.sky }]}>
        <View style={s.spread}>
          <View style={[styles.artTile, { backgroundColor: colors[item.background] }]}><GalleryIcon name={item.icon} size={36} /></View>
          <Icon name="arrow-forward-outline" size={17} color={colors.blue} />
        </View>
        <View style={{ gap: 3 }}><Text style={s.title}>{item.title}</Text><Text style={s.body}>{item.subtitle}</Text></View>
      </Pressable>
    ))}</View>
    {!wide && dashboard && <ScheduleSummary schedule={schedule ?? null} />}
    <Button label="Panduan penggunaan" icon="school-outline" variant="outline" onPress={() => router.push('/tutorial')} />
  </Screen>;
}

function HomeHeaderActions({ user, unread }: { user?: Dashboard['user']; unread: number }) {
  const { s } = useUi();
  const styles = useStyles();

  return <View style={s.row}>
    <View>
      <IconButton icon={unread > 0 ? 'notifications' : 'notifications-outline'}
        label={unread > 0 ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}
        onPress={() => router.navigate('/notifikasi')} />
      {unread > 0 && <View style={styles.notificationBadge} pointerEvents="none" aria-hidden>
        <Text style={styles.notificationCount}>{unread > 99 ? '99+' : unread}</Text>
      </View>}
    </View>
    {user && <Pressable accessibilityRole="button" accessibilityLabel="Buka akun" onPress={() => router.navigate('/akun')}>
      <Avatar name={user.name} url={user.avatar_url} />
    </Pressable>}
  </View>;
}

function ScheduleSummary({ schedule }: { schedule: Schedule | null }) {
  const { colors, s } = useUi();
  const styles = useStyles();
  const shifts = schedule ? assignedShifts(schedule) : [];
  const single = shifts.length === 1 ? shifts[0] : undefined;
  return <Card>
    <View style={s.row}><View style={styles.artTile}><GalleryIcon name="calendar" size={34} /></View><View style={s.flex}><Text style={s.title}>Jadwal kerja</Text><Text style={s.body}>{single?.name ?? (shifts.length ? `${shifts.length} shift terjadwal` : 'Belum terjadwal')}</Text></View></View>
    {schedule && <>
      {single ? <>
        <Text style={styles.shift}>{timeLabel(single.start_time)} – {timeLabel(single.end_time)} <Text style={styles.wib}>WIB</Text></Text>
        <ScheduleWorkDays days={single.work_days} />
      </> : shifts.map((shift) => <ShiftSummary key={shift.id} shift={shift} />)}
      <View style={s.row}><Icon name="location-outline" color={colors.mute} size={18} /><Text style={[s.body, s.flex]}>{schedule.office.name}</Text></View>
    </>}
    <Button label="Lihat jadwal" variant="outline" onPress={() => router.push('/jadwal')} />
  </Card>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  notificationBadge: { position: 'absolute', top: -5, right: -5, minWidth: 20, borderRadius: 12, borderWidth: 2,
    borderColor: colors.paper, backgroundColor: colors.red, paddingHorizontal: 3, alignItems: 'center' },
  notificationCount: { color: colors.paper, fontSize: 10, fontWeight: '800', fontVariant: ['tabular-nums'] },
  date: { color: colors.blue, fontSize: 13, fontWeight: '700' },
  grid: { gap: 12 },
  wideGrid: { flexDirection: 'row' },
  hero: { backgroundColor: colors.mediumBlue, borderRadius: 21, overflow: 'hidden', padding: 17, gap: 12 },
  heroLabel: { color: colors.onBlueMuted, fontWeight: '700', fontSize: 14 },
  heroStatus: { color: colors.onBlue, fontSize: 23, fontWeight: '800', letterSpacing: -0.5 },
  shift: { fontSize: 24, fontWeight: '800', color: colors.heading, fontVariant: ['tabular-nums'] },
  wib: { fontSize: 12, color: colors.mute },
  artTile: { width: 47, height: 47, borderRadius: 13, backgroundColor: colors.artwork, alignItems: 'center', justifyContent: 'center' },
  services: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  service: { flexBasis: '46%', flexGrow: 1, minWidth: 125, minHeight: 122, justifyContent: 'space-between', gap: 9, padding: 13, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.paper },
  wideService: { flexBasis: '22%' },
}));
