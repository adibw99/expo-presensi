import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Field, Icon, Notice, Screen, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { RequestCard } from '@/components/records';
import { appendUpload, type Envelope, errorMessage, type RequestRecord, type Upload } from '@/lib/api';
import { dateLabel, today, validDate } from '@/lib/format';
import { useSession } from '@/lib/session';

const types = {
  leave: [
    { value: 'leave', label: 'Cuti' }, { value: 'sick', label: 'Sakit' },
    { value: 'important_reason', label: 'Alasan penting' }, { value: 'excused_absence', label: 'Izin' },
  ],
  confirmation: [
    { value: 'permission', label: 'Izin TL/PSW/Tidak Masuk Kerja' }, { value: 'forgotten', label: 'Lupa absen' },
  ],
};

const fileTypes: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const validTime = (time: string) => !time || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);

export default function RequestFormScreen() {
  const { colors, s } = useUi();
  const styles = useStyles();
  const params = useLocalSearchParams<{ jenis?: string; tanggal?: string; datang?: string; pulang?: string; absen?: string }>();
  const confirmation = params.jenis === 'konfirmasi';
  const [type, setType] = useState(() => confirmation ? (params.absen === 'true' || (params.datang && params.pulang) ? 'permission' : 'forgotten') : 'leave');
  const [date, setDate] = useState(() => confirmation ? params.tanggal ?? '' : today());
  const [endDate, setEndDate] = useState('');
  const [start, setStart] = useState(params.datang ?? '');
  const [end, setEnd] = useState(params.pulang ?? '');
  const [reason, setReason] = useState('');
  const [evidence, setEvidence] = useState<Upload>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<RequestRecord>();
  const sending = useRef(false);
  const { api } = useSession();
  const title = confirmation ? 'Ajukan konfirmasi' : 'Ajukan cuti atau izin';
  const goToRequests = () => router.dismissTo({ pathname: '/pengajuan', params: { jenis: confirmation ? 'konfirmasi' : 'cuti' } });

  async function chooseFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'], copyToCacheDirectory: true, base64: false });
      if (result.canceled) return;
      const file = result.assets[0];
      if (file.file && file.uri.startsWith('blob:')) URL.revokeObjectURL(file.uri);
      const fileType = fileTypes[file.name.split('.').pop()?.toLowerCase() ?? ''];
      if (!fileType || (file.size ?? 0) > 5 * 1024 * 1024) throw new Error('Pilih file PDF, JPG, atau PNG berukuran maksimal 5 MB.');
      setEvidence({ name: file.name, uri: file.uri, type: fileType, file: file.file });
      setError('');
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  async function submit() {
    if (sending.current) return;
    const periodEnd = endDate.trim() || date.trim();
    const begin = date.trim();
    const startTime = start.trim();
    const endTime = end.trim();
    if (!validDate(begin) || (!confirmation && !validDate(periodEnd))) {
      setError('Masukkan tanggal yang valid dengan format YYYY-MM-DD.');
      return;
    }
    if (!confirmation && periodEnd < begin) {
      setError('Tanggal selesai harus sama atau sesudah tanggal mulai.');
      return;
    }
    if (confirmation && (!validTime(startTime) || !validTime(endTime))) {
      setError('Masukkan jam dengan format HH:mm atau biarkan kosong.');
      return;
    }
    if (!reason.trim() || !evidence) {
      setError('Isi alasan dan lampirkan bukti pengajuan.');
      return;
    }
    sending.current = true;
    setBusy(true);
    setError('');
    try {
      const body = new FormData();
      body.append('date', begin);
      body.append('request_type', type);
      body.append('reason', reason.trim());
      if (confirmation) {
        if (startTime) body.append('requested_start_time', startTime);
        if (endTime) body.append('requested_end_time', endTime);
      } else {
        body.append('end_date', periodEnd);
      }
      appendUpload(body, 'evidence', evidence);
      const result = await api<Envelope<RequestRecord>>(confirmation ? '/attendance-confirmations' : '/leave-requests', { method: 'POST', body });
      setSent(result.data);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return <Screen title={title}>
    {sent ? <>
      <Notice tone="green">Pengajuan terkirim. UPSDM akan meninjaunya.</Notice>
      <RequestCard record={sent} />
      <Button label="Lihat riwayat pengajuan" icon="arrow-forward" onPress={goToRequests} />
    </> : confirmation && !validDate(date) ? <>
      <Notice>Pilih tanggal dari rekap atau daftar konfirmasi presensi.</Notice>
      <Button label="Pilih tanggal presensi" icon="calendar-outline" onPress={goToRequests} />
    </> : <>
      {confirmation && <Notice>Tanggal presensi {dateLabel(date, 'long')}</Notice>}
      <Card>
        <Text style={s.label}>Jenis pengajuan</Text>
        <View style={s.wrap} accessibilityRole="radiogroup">
          {types[confirmation ? 'confirmation' : 'leave'].map((item) => <Pressable key={item.value} accessibilityRole="radio"
            accessibilityState={{ checked: type === item.value }} disabled={busy} onPress={() => setType(item.value)}
            style={[styles.choice, type === item.value && styles.active]}>
            <Text style={[s.label, type === item.value && { color: colors.blue }]}>{item.label}</Text>
          </Pressable>)}
        </View>
        {confirmation ? <View style={s.split}>
          <View style={s.flex}><Field label="Jam datang (opsional)" placeholder="HH:mm" maxLength={5} value={start} onChangeText={setStart} editable={!busy} /></View>
          <View style={s.flex}><Field label="Jam pulang (opsional)" placeholder="HH:mm" maxLength={5} value={end} onChangeText={setEnd} editable={!busy} /></View>
        </View> : <>
          <Field label="Tanggal mulai" icon="calendar-outline" placeholder="YYYY-MM-DD" maxLength={10} value={date} onChangeText={setDate} editable={!busy} />
          <Field label="Tanggal selesai (opsional)" icon="calendar-outline" placeholder="YYYY-MM-DD" maxLength={10} value={endDate} onChangeText={setEndDate} editable={!busy} />
          <Text style={s.body}>Kosongkan tanggal selesai untuk pengajuan satu hari.</Text>
        </>}
        <Field label="Alasan" placeholder="Jelaskan alasan pengajuan Anda" value={reason} onChangeText={setReason} maxLength={2000} multiline editable={!busy} />
      </Card>
      <Card>
        <View style={s.row}><Icon name="attach-outline" color={colors.blue} /><Text style={s.title}>Bukti pengajuan</Text></View>
        <Text style={s.body}>{evidence?.name ?? 'Unggah PDF, JPG, atau PNG. Maksimal 5 MB.'}</Text>
        <Button label={evidence ? 'Ganti file' : 'Pilih file'} icon="cloud-upload-outline" variant="outline" disabled={busy} onPress={() => void chooseFile()} />
        {evidence && <Button label="Hapus file" icon="close-outline" variant="outline" disabled={busy} onPress={() => setEvidence(undefined)} />}
      </Card>
      {error ? <Notice tone="red">{error}</Notice> : null}
      <Button label={confirmation ? 'Kirim konfirmasi' : 'Kirim pengajuan'} icon="send-outline" busy={busy} onPress={() => void submit()} />
    </>}
  </Screen>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  choice: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: colors.controlBorder, borderRadius: 10 },
  active: { backgroundColor: colors.sky, borderColor: colors.blue },
}));
