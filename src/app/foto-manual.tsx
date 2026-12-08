import { File } from 'expo-file-system';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Notice, Screen, Section, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { SelfieCamera } from '@/components/selfie-camera';
import { errorMessage, type Upload } from '@/lib/api';
import { clock, dateLabel, today } from '@/lib/format';
import { getCurrentLocation, getLocationAddress } from '@/lib/location';
import { manualPhotoCredit, manualPhotoHeight, manualPhotoStampStyle, manualPhotoWidth } from '@/lib/manual-photo';
import { saveManualPhoto } from '@/lib/save-manual-photo';
import { useSession } from '@/lib/session';

type ManualPhoto = { uri: string; capturedAt: Date };
type PhotoLocation =
  | { status: 'loading' }
  | { status: 'available'; address?: string; coordinates: string }
  | { status: 'unavailable'; reason: string };

export default function ManualPhotoScreen() {
  const { s } = useUi();
  const styles = useStyles();
  const { signedIn } = useSession();
  const [cameraOpen, setCameraOpen] = useState(true);
  const [photo, setPhoto] = useState<ManualPhoto>();
  const [location, setLocation] = useState<PhotoLocation>({ status: 'loading' });
  const [loadedPhoto, setLoadedPhoto] = useState<ManualPhoto>();
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const frame = useRef<ComponentRef<typeof View>>(null);
  const captureSequence = useRef(0);
  const saveInProgress = useRef(false);

  useEffect(() => () => { captureSequence.current += 1; }, []);

  useEffect(() => {
    const uri = photo?.uri;
    return () => {
      if (Platform.OS === 'web' || !uri?.startsWith('file://')) return;
      try {
        const temporaryPhoto = new File(uri);
        if (temporaryPhoto.exists) temporaryPhoto.delete();
      } catch {
        // The camera's cache may already have been cleared.
      }
    };
  }, [photo?.uri]);

  async function recordLocation(sequence: number) {
    try {
      const fix = await getCurrentLocation();
      if (sequence !== captureSequence.current) return;
      const { latitude, longitude } = fix.coords;
      const address = await getLocationAddress({ latitude, longitude });
      if (sequence === captureSequence.current) {
        setLocation({ status: 'available', address, coordinates: `${latitude.toFixed(6)} | ${longitude.toFixed(6)}` });
      }
    } catch (failure) {
      if (sequence === captureSequence.current) setLocation({ status: 'unavailable', reason: errorMessage(failure) });
    }
  }

  function onCapture(file: Upload, capturedAt: Date) {
    const sequence = ++captureSequence.current;
    setPhoto({ uri: file.uri, capturedAt });
    setLoadedPhoto(undefined);
    setLocation({ status: 'loading' });
    setError('');
    setNotice('');
    setCameraOpen(false);
    void recordLocation(sequence);
  }

  const stamp = {
    address: location.status === 'available'
      ? location.address ?? 'Alamat tidak tersedia'
      : location.status === 'loading' ? 'Mencari lokasi…' : 'Lokasi tidak tersedia',
    coordinates: location.status === 'available' ? location.coordinates : undefined,
    dateTime: photo ? `${dateLabel(today(photo.capturedAt), 'long')} · ${clock(photo.capturedAt)} WIB` : '',
  };

  async function save() {
    if (!photo || loadedPhoto !== photo || location.status === 'loading' || !frame.current || saveInProgress.current) return;
    saveInProgress.current = true;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const name = `foto-manual-ppnpn-${today(photo.capturedAt)}-${clock(photo.capturedAt).replaceAll(':', '')}`;
      setNotice(await saveManualPhoto({ frame: frame.current, uri: photo.uri, name, stamp }));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  }

  return <Screen title="Foto manual" backTo={signedIn ? '/presensi' : '/'}>
    {photo ? <View style={styles.result}>
      <Section title="Hasil foto" />
      <View style={styles.preview}>
        <View ref={frame} collapsable={false} style={styles.frame}>
          <Image
            key={photo.capturedAt.getTime()}
            source={{ uri: photo.uri }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onLoad={() => setLoadedPhoto(photo)}
            onError={() => setError('Foto belum dapat ditampilkan. Silakan ambil ulang.')}
            accessibilityLabel="Hasil kamera manual"
          />
          <View style={styles.stamp}>
            <Text style={styles.address} allowFontScaling={false}>{stamp.address}</Text>
            {stamp.coordinates && <Text style={styles.metadata} allowFontScaling={false}>{stamp.coordinates}</Text>}
            <Text style={styles.metadata} allowFontScaling={false}>{stamp.dateTime}</Text>
            <Text style={styles.signature} allowFontScaling={false}>{manualPhotoCredit}</Text>
          </View>
        </View>
      </View>
      {location.status === 'unavailable' && <Notice tone="gold">{location.reason} Foto tetap dapat disimpan dengan tanggal dan jam.</Notice>}
      {error ? <Notice tone="red">{error}</Notice> : null}
      {notice ? <Notice tone="green">{notice}</Notice> : null}
      <Button label="Simpan foto" icon="download-outline" busy={saving}
        disabled={loadedPhoto !== photo || location.status === 'loading'} onPress={() => void save()} />
      <Button label="Ambil ulang" variant="outline" icon="camera-outline" disabled={saving} onPress={() => setCameraOpen(true)} />
    </View> : <Card>
      <Text style={s.section}>Bukti kendala presensi</Text>
      <Text style={s.body}>Ambil foto langsung dari kamera. Tanggal, jam WIB, dan lokasi yang tersedia akan tercetak pada hasil foto.</Text>
      <Button label="Ambil foto" icon="camera-outline" onPress={() => setCameraOpen(true)} />
    </Card>}
    <SelfieCamera title="Kamera manual" open={cameraOpen} onClose={() => setCameraOpen(false)} onCapture={onCapture} />
  </Screen>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  result: { alignSelf: 'center', width: '100%', maxWidth: 450, gap: 12 },
  preview: { borderRadius: 19, overflow: 'hidden' },
  frame: { width: '100%', aspectRatio: manualPhotoWidth / manualPhotoHeight, backgroundColor: colors.deepBlue, justifyContent: 'flex-end' },
  stamp: manualPhotoStampStyle.panel,
  address: manualPhotoStampStyle.address,
  metadata: { ...manualPhotoStampStyle.metadata, fontVariant: ['tabular-nums'] },
  signature: manualPhotoStampStyle.credit,
}));
