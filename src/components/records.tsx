import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Icon, IconButton, Notice, Tag, type Tone, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { errorMessage, type RecapDay, type RequestRecord } from '@/lib/api';
import { dateLabel, timeLabel } from '@/lib/format';
import { useSession } from '@/lib/session';

export function Segments<T extends string>({ options, selected, onChange }: {
  options: readonly { value: T; label: string }[]; selected: T; onChange: (value: T) => void;
}) {
  const { colors } = useUi();
  const styles = useStyles();
  return <View style={styles.segments} accessibilityRole="tablist">
    {options.map(({ value, label }) => <Pressable key={value} accessibilityRole="tab" aria-selected={value === selected} onPress={() => onChange(value)}
      style={[styles.segment, value === selected && styles.selected]}>
      <Text style={[styles.segmentText, value === selected && { color: colors.blue }]}>{label}</Text>
    </Pressable>)}
  </View>;
}

export function Pager({ current, last, setPage, disabled }: { current: number; last: number; setPage: (page: number) => void; disabled?: boolean }) {
  const { s } = useUi();
  if (last <= 1) return null;
  return <View style={s.spread}>
    <IconButton icon="chevron-back" label="Halaman sebelumnya" disabled={disabled || current <= 1} onPress={() => setPage(current - 1)} />
    <Text style={s.label}>Halaman {current} dari {last}</Text>
    <IconButton icon="chevron-forward" label="Halaman berikutnya" disabled={disabled || current >= last} onPress={() => setPage(current + 1)} />
  </View>;
}

export function RecapStatus({ label, color }: { label: string; color: string }) {
  const tones: Record<string, Tone> = { success: 'green', info: 'blue', warning: 'gold', danger: 'red' };
  return <Tag tone={tones[color] ?? 'gray'}>{label}</Tag>;
}

export function Disclosure({ title, summary, children }: React.PropsWithChildren<{ title: string; summary: React.ReactNode }>) {
  const { colors, s } = useUi();
  const styles = useStyles();
  const [expanded, setExpanded] = useState(false);
  return <View style={styles.disclosure}>
    <Pressable accessibilityRole="button" aria-expanded={expanded} accessibilityLabel={title} onPress={() => setExpanded(!expanded)}
      style={({ pressed }) => [styles.trigger, pressed && { backgroundColor: colors.bg }]}>
      <View style={[s.flex, s.stack]}><Text style={s.title}>{title}</Text>{summary}</View>
      <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={19} color={colors.blue} />
    </Pressable>
    {expanded && <View style={styles.expanded}>{children}</View>}
  </View>;
}

export function ConfirmAttendanceButton({ day }: { day: RecapDay }) {
  return <Button label="Ajukan konfirmasi" icon="clipboard-outline" onPress={() => router.push({
    pathname: '/form-pengajuan',
    params: {
      jenis: 'konfirmasi', tanggal: day.date, datang: day.check_in_time?.slice(0, 5) ?? '',
      pulang: day.check_out_time?.slice(0, 5) ?? '', absen: String(day.check_in_status === 'not_present'),
    },
  })} />;
}

const mimeExtensions: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };

function evidenceType(bytes: Uint8Array<ArrayBuffer>, header: string | null) {
  if (bytes[0] === 0x25 && bytes[1] === 0x50) return 'application/pdf';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return 'image/png';
  const mime = header?.split(';')[0] ?? '';
  return mime in mimeExtensions ? mime : 'application/octet-stream';
}

function saveWeb(bytes: Uint8Array<ArrayBuffer>, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function RequestCard({ record, showDate = true }: { record: RequestRecord; showDate?: boolean }) {
  const { s } = useUi();
  const { authorized } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const tone = { approved: 'green', rejected: 'red', pending: 'gold' } as const;

  async function download() {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const response = await authorized(`/attendance-confirmations/${encodeURIComponent(record.id)}/evidence`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const mime = evidenceType(bytes, response.headers.get('content-type'));
      const name = `bukti-presensi-${record.date}.${mimeExtensions[mime] ?? 'bin'}`;
      if (Platform.OS === 'web') {
        saveWeb(bytes, mime, name);
      } else {
        if (!(await Sharing.isAvailableAsync())) throw new Error('Perangkat ini tidak mendukung penyimpanan lampiran melalui menu berbagi.');
        const file = new File(Paths.cache, 'bukti-ppnpn', encodeURIComponent(record.id), name);
        file.create({ intermediates: true, overwrite: true });
        file.write(bytes);
        await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: 'Simpan lampiran' });
      }
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <Card>
    <View style={s.stack}>
      <Text style={s.title}>{record.request_type_label}</Text>
      {showDate && <Text style={s.body}>{dateLabel(record.date)}{record.end_date && record.end_date !== record.date ? ` – ${dateLabel(record.end_date)}` : ''}</Text>}
      <Tag tone={tone[record.status] ?? 'gray'}>{record.status_label}</Tag>
    </View>
    {(record.requested_start_time || record.requested_end_time) && <Text style={s.body}>Jam yang diajukan {timeLabel(record.requested_start_time)} – {timeLabel(record.requested_end_time)} WIB</Text>}
    <Text style={s.body}>{record.reason}</Text>
    {record.review_note && <Notice tone={tone[record.status] ?? 'gray'}>Catatan UPSDM · {record.review_note}</Notice>}
    {error ? <Notice tone="red">{error}</Notice> : null}
    {record.evidence_url && <Button label="Unduh lampiran" icon="download-outline" variant="outline" busy={busy} onPress={() => void download()} />}
  </Card>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  segments: { flexDirection: 'row', gap: 4, borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: colors.bg, padding: 4 },
  segment: { flex: 1, borderRadius: 9, minHeight: 42, justifyContent: 'center', alignItems: 'center', padding: 6 },
  selected: { backgroundColor: colors.paper, boxShadow: colors.shadow },
  segmentText: { color: colors.mute, fontWeight: '800', fontSize: 13, textAlign: 'center' },
  disclosure: { borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, overflow: 'hidden' },
  trigger: { padding: 14, flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 65 },
  expanded: { padding: 14, borderTopWidth: 1, borderTopColor: colors.line, gap: 10 },
}));
