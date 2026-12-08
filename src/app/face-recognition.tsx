import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { Button, Card, IconTile, Notice, QueryStatus, Screen, Section, Tag, type Tone, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { SelfieCamera } from '@/components/selfie-camera';
import { useApiQuery } from '@/hooks/use-api-query';
import { appendUpload, type Envelope, errorMessage, type FaceEnrollment, type Upload } from '@/lib/api';
import { enrollmentPhotoPath } from '@/lib/enrollment-photo';
import { dateLabel, today } from '@/lib/format';
import { readImageDataUri } from '@/lib/image-data';
import { useSession } from '@/lib/session';

const path = '/face-enrollment';
const statusLabels: Record<FaceEnrollment['status'], { label: string; tone: Tone }> = {
  unregistered: { label: 'Belum terdaftar', tone: 'gray' },
  pending: { label: 'Menunggu persetujuan', tone: 'gold' },
  approved: { label: 'Disetujui', tone: 'green' },
  rejected: { label: 'Ditolak', tone: 'red' },
};

function removeCameraFile(uri: string) {
  if (Platform.OS === 'web' || !uri.startsWith('file://')) return;
  try { new File(uri).delete(); } catch {
    // The camera cache may already have been cleared.
  }
}

export default function FaceRecognitionScreen() {
  const styles = useStyles();
  const query = useApiQuery<Envelope<FaceEnrollment>>(path);
  const enrollment = query.data?.data;

  return <Screen title="Face Recognition" backTo="/akun" refresh={query.refresh} refreshing={query.pending && Boolean(enrollment)}>
    <View style={styles.content}>
      <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(enrollment)} retry={query.refresh} />
      {!query.error && enrollment && (enrollment.enabled === true || typeof enrollment.can_submit === 'boolean'
        ? <FaceRegistration enrollment={enrollment} disabled={query.pending} refresh={query.refresh} />
        : <Notice>Pencocokan wajah tidak aktif di server. Ketentuan foto presensi mengikuti pengaturan akun.</Notice>)}
    </View>
  </Screen>;
}

function FaceRegistration({ enrollment, disabled, refresh }: { enrollment: FaceEnrollment; disabled: boolean; refresh: () => Promise<void> }) {
  const { s } = useUi();
  const styles = useStyles();
  const { api } = useSession();
  const [camera, setCamera] = useState(false);
  const [photo, setPhoto] = useState<Upload>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const upload = useRef<AbortController | null>(null);
  const status = statusLabels[enrollment.status];
  const canSubmit = enrollment.can_submit ?? (enrollment.enabled === true && enrollment.status !== 'pending');

  useEffect(() => {
    if (!photo) return;
    return () => {
      if (upload.current) upload.current.abort();
      else removeCameraFile(photo.uri);
    };
  }, [photo]);

  async function submit() {
    if (!photo || !canSubmit || disabled || upload.current) return;
    const controller = new AbortController();
    upload.current = controller;
    setSending(true);
    setError('');
    setNotice('');
    try {
      const body = new FormData();
      appendUpload(body, 'photo', { ...photo, name: 'foto-wajah.jpg' });
      await api<Envelope<FaceEnrollment>>(path, { method: 'POST', body, signal: controller.signal });
      if (controller.signal.aborted) return;
      setPhoto(undefined);
      setNotice('Foto wajah dikirim untuk ditinjau.');
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure));
      return;
    } finally {
      upload.current = null;
      if (controller.signal.aborted) removeCameraFile(photo.uri);
      else setSending(false);
    }
    await refresh();
  }

  if (!status) return null;

  return <>
    <Card>
      <View style={s.row}>
        <IconTile name="scan-outline" />
        <View style={[s.flex, s.stack]}>
          <Text style={s.section}>Registrasi wajah</Text>
          <Text style={s.body}>{!enrollment.enabled ? 'Foto pendaftaran ditinjau secara manual oleh UPSDM.'
            : enrollment.required ? 'Verifikasi wajah diwajibkan saat presensi.' : 'Daftarkan foto untuk verifikasi wajah saat presensi.'}</Text>
        </View>
      </View>
      {!canSubmit
        ? <Notice tone="gold">{enrollment.status === 'pending' ? 'Tunggu hasil peninjauan sebelum mengirim foto baru.' : 'Pengiriman foto pendaftaran belum tersedia.'}</Notice>
        : <>
          {photo && <>
            <Image source={{ uri: photo.uri }} style={styles.portrait} contentFit="cover" cachePolicy="none" accessibilityLabel="Pratinjau foto wajah" />
            {enrollment.status === 'approved' && <Notice tone="gold">Jika foto ini dikirim, registrasi akan menunggu persetujuan kembali.</Notice>}
            <Button label="Kirim foto wajah" icon="send-outline" busy={sending} disabled={disabled} onPress={() => void submit()} />
          </>}
          <Button label={photo ? 'Ambil ulang foto' : enrollment.status === 'approved' ? 'Ganti foto wajah' : 'Ambil foto wajah'}
            icon="camera-outline" variant={photo ? 'outline' : 'primary'} disabled={sending || disabled} onPress={() => setCamera(true)} />
          {photo && <Button label="Batalkan foto" variant="outline" disabled={sending} onPress={() => { setPhoto(undefined); setError(''); }} />}
        </>}
      {error ? <Notice tone="red">{error}</Notice> : null}
      {notice ? <Notice tone="green">{notice}</Notice> : null}
    </Card>
    <Section title="Status registrasi" />
    <Card>
      <Tag tone={status.tone}>{status.label}</Tag>
      {enrollment.submitted_at && <Text style={s.body}>Dikirim {dateLabel(today(new Date(enrollment.submitted_at)))}</Text>}
      {enrollment.reviewed_at && <Text style={s.body}>Ditinjau {dateLabel(today(new Date(enrollment.reviewed_at)))}</Text>}
      {enrollment.review_note && <Text style={s.body}>Catatan peninjau · {enrollment.review_note}</Text>}
      {enrollment.photo_url && <EnrollmentPhoto key={enrollment.photo_url} url={enrollment.photo_url} />}
    </Card>
    <SelfieCamera title="Foto registrasi wajah" open={canSubmit && camera} onClose={() => setCamera(false)}
      onCapture={(file) => { setPhoto(file); setError(''); setNotice(''); setCamera(false); }} />
  </>;
}

function EnrollmentPhoto({ url }: { url: string }) {
  const { s } = useUi();
  const styles = useStyles();
  const { authorized } = useSession();
  const [uri, setUri] = useState('');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const photoPath = enrollmentPhotoPath(url);

  useEffect(() => {
    if (!photoPath) return;
    const controller = new AbortController();
    void authorized(photoPath, { signal: controller.signal })
      .then(readImageDataUri)
      .then((source) => { if (!controller.signal.aborted) setUri(source); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt, authorized, photoPath]);

  if (!photoPath) return <Text style={s.body}>Foto registrasi tidak tersedia.</Text>;
  if (failed) return <Button label="Muat ulang foto registrasi" variant="outline" icon="refresh-outline"
    onPress={() => { setFailed(false); setUri(''); setAttempt((count) => count + 1); }} />;
  if (!uri) return <Text style={s.body}>Memuat foto registrasi…</Text>;
  return <Image source={{ uri }} style={styles.portrait} contentFit="cover" cachePolicy="none"
    onError={() => setFailed(true)} accessibilityLabel="Foto registrasi tersimpan" />;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 14 },
  portrait: { width: 152, aspectRatio: 3 / 4, borderRadius: 14, alignSelf: 'center', backgroundColor: colors.sky },
}));
