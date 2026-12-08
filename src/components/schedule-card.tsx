import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Empty, Icon, PunchTimes, Tag, useUi } from '@/components/ppnpn-ui';
import type { Schedule, ScheduleShift, ShiftSnapshot } from '@/lib/api';
import { assignedShifts } from '@/lib/attendance-shifts';
import { timeLabel } from '@/lib/format';
import { createThemeHook } from '@/lib/theme';

const weekdays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function ScheduleWorkDays({ days }: { days?: number[] }) {
  const { colors, s } = useUi();
  if (!Array.isArray(days)) return null;
  const labels = weekdays.filter((_, index) => days.includes(index + 1));

  return <View style={s.row}>
    <Icon name="calendar-outline" color={colors.blue} size={19} />
    <View style={s.flex}>
      <Text style={s.label}>Hari kerja</Text>
      <Text style={s.body}>{labels.join(', ') || 'Tidak ada hari kerja terjadwal.'}</Text>
    </View>
  </View>;
}

export function ShiftSummary({ shift }: { shift: ShiftSnapshot }) {
  const { s } = useUi();
  return <Text style={s.body}>{shift.name ?? 'Shift tercatat'} · {timeLabel(shift.start_time)}–{timeLabel(shift.end_time)} WIB{shift.crosses_midnight ? ' (hari berikutnya)' : ''}</Text>;
}

type ShiftSelection = { options: ScheduleShift[]; select: (id: string) => void; disabled: boolean };

export function ScheduleCard({ schedule, shift, showAll, selection }: {
  schedule: Schedule | null;
  shift?: ShiftSnapshot | null;
  showAll?: boolean;
  selection?: ShiftSelection;
}) {
  const { colors, s } = useUi();
  const styles = useStyles();
  if (!schedule) return <Card><Empty title="Jadwal belum diatur" description="Hubungi UPSDM untuk pengaturan jadwal dan kantor." icon="calendar-clear-outline" /></Card>;
  const displayed = shift === undefined ? schedule.shift : shift;
  const shifts = showAll ? assignedShifts(schedule) : [];
  const choosing = Boolean(selection && selection.options.length > 1);
  return <Card>
    <View style={s.spread}><Text style={[s.section, s.flex]}>{showAll ? 'Shift terjadwal' : choosing ? 'Pilih shift presensi' : displayed?.name ?? (displayed ? 'Shift tercatat' : 'Lokasi kerja')}</Text><Tag>{schedule.is_wfa ? 'WFA' : 'WFO'}</Tag></View>
    {showAll ? shifts.map((item) => <View key={item.id} style={styles.assignment}>
      <Text style={s.title}>{item.name}</Text>
      <View style={styles.tags}>
        {item.is_primary !== undefined && <Tag tone={item.is_primary ? 'blue' : 'gray'}>{item.is_primary ? 'Shift utama' : 'Shift tambahan'}</Tag>}
        {item.is_working_today !== undefined && <Tag tone={item.is_working_today ? 'green' : 'gray'}>{item.is_working_today ? 'Terjadwal hari ini' : 'Di luar jadwal hari ini'}</Tag>}
      </View>
      <ShiftHours shift={item} />
      <ScheduleWorkDays days={item.work_days} />
    </View>) : <>
      {choosing && selection && <View style={s.stack} accessibilityRole="radiogroup">
        {selection.options.map((item) => {
          const selected = item.id === displayed?.id;
          return <Pressable key={item.id} accessibilityRole="radio" aria-checked={selected} aria-disabled={selection.disabled}
            disabled={selection.disabled} onPress={() => selection.select(item.id)}
            style={({ pressed }) => [styles.option, (selected || pressed) && styles.selected]}>
            <Icon name={selected ? 'radio-button-on-outline' : 'radio-button-off-outline'} color={colors.blue} size={22} />
            <View style={s.flex}><Text style={s.title}>{item.name}</Text>
              <Text style={s.body}>{timeLabel(item.start_time)}–{timeLabel(item.end_time)} WIB{item.crosses_midnight ? ' · Pulang esok hari' : ''}</Text></View>
          </Pressable>;
        })}
      </View>}
      {!choosing && displayed && <ShiftHours shift={displayed} />}
      {displayed && 'work_days' in displayed && Array.isArray(displayed.work_days) && <ScheduleWorkDays days={displayed.work_days} />}
    </>}
    {showAll && shifts.length === 0 && <Text style={s.body}>Belum ada shift terjadwal.</Text>}
    <View style={s.row}><Icon name="location-outline" color={colors.blue} /><Text style={[s.label, s.flex]}>{schedule.office.name}</Text></View>
    <Text style={s.body}>{schedule.is_wfa ? 'Presensi dapat dilakukan di luar kantor.' : `Radius presensi kantor ${schedule.office.radius_meters} m.`}</Text>
  </Card>;
}

function ShiftHours({ shift }: { shift: ShiftSnapshot }) {
  const { s } = useUi();
  return <>
    <PunchTimes start={shift.start_time} end={shift.end_time} />
    {shift.crosses_midnight && <Text style={s.body}>Shift berakhir pada hari berikutnya.</Text>}
  </>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  assignment: { gap: 9, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderWidth: 1, borderColor: colors.controlBorder, borderRadius: 12 },
  selected: { backgroundColor: colors.sky, borderColor: colors.blue },
}));
