import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton, Notice, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { errorMessage, type Upload } from '@/lib/api';

type CameraCallbacks = {
  title?: string;
  preparePhoto?: (file: Upload) => Promise<Upload>;
  onClose: () => void;
  onCapture: (file: Upload, capturedAt: Date) => void;
};

export function SelfieCamera({ open, ...camera }: CameraCallbacks & { open: boolean }) {
  return <Modal visible={open} animationType="slide" onRequestClose={camera.onClose}>
    {open && <CameraContent {...camera} />}
  </Modal>;
}

function CameraContent({ title = 'Foto presensi', preparePhoto, onClose, onCapture }: CameraCallbacks) {
  const { s } = useUi();
  const styles = useStyles();
  const [permission, requestPermission] = useCameraPermissions();
  const ref = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function take() {
    const camera = ref.current;
    if (!camera || !ready || busy) return;
    setBusy(true);
    setError('');
    try {
      const capturedAt = new Date();
      const result = await camera.takePictureAsync({ quality: 0.6, imageType: 'jpg' });
      const uri = result?.uri || (result?.base64 ? `data:image/jpeg;base64,${result.base64}` : '');
      if (!uri) throw new Error('Foto belum dapat diambil.');
      const blob = Platform.OS === 'web' ? await (await fetch(uri)).blob() : undefined;
      const name = 'presensi.jpg';
      const photo = { uri, name, type: 'image/jpeg', file: blob ? new File([blob], name, { type: 'image/jpeg' }) : undefined };
      const prepared = preparePhoto ? await preparePhoto(photo) : photo;
      if (ref.current !== camera) return;
      onCapture(prepared, capturedAt);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  async function allow() {
    try {
      const result = await requestPermission();
      if (!result.granted) setError('Izinkan kamera melalui pengaturan perangkat atau browser.');
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  return <SafeAreaView style={styles.page}><View style={styles.content}>
    <View style={s.spread}>
      <Text style={s.section}>{title}</Text>
      <IconButton icon="close" label="Tutup kamera" onPress={onClose} disabled={busy} />
    </View>
    {error ? <Notice tone="red">{error}</Notice> : null}
    {permission?.granted ? <>
      <View style={styles.preview}>
        <CameraView ref={ref} style={StyleSheet.absoluteFill} facing="front" onCameraReady={() => setReady(true)}
          onMountError={() => { setReady(false); setError('Kamera depan tidak tersedia. Periksa izin atau sambungan kamera.'); }} />
      </View>
      <Text style={s.body}>Posisikan wajah di tengah dengan cahaya yang cukup.</Text>
      <Button label="Ambil foto" icon="camera-outline" onPress={() => void take()} disabled={!ready} busy={busy} />
    </> : <>
      <Text style={s.body}>Aktifkan izin kamera untuk mengambil foto wajah.</Text>
      <Button label="Izinkan kamera" icon="camera-outline" onPress={() => void allow()} disabled={!permission || permission.canAskAgain === false} />
    </>}
  </View></SafeAreaView>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, width: '100%', maxWidth: 570, alignSelf: 'center', padding: 18, gap: 15 },
  preview: { flex: 1, minHeight: 170, overflow: 'hidden', borderRadius: 20, backgroundColor: colors.deepBlue },
}));
