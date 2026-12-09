import { Image, type ImageLoadEventData } from 'expo-image';
import { useRef, useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton, Notice, useUi } from '@/components/ppnpn-ui';
import { cardPhotoOverflow, cardPhotoPlacement, type CardPhotoCrop, defaultCardPhotoCrop, maximumCardPhotoZoom, moveCardPhoto } from '@/lib/card-photo';
import { createThemeHook } from '@/lib/theme';

export function CardPortraitImage({ uri, crop, onLoad, onError }: {
  uri: string; crop: CardPhotoCrop; onLoad?: (event: ImageLoadEventData) => void; onError?: () => void;
}) {
  const { size, left, top, positionX, positionY } = cardPhotoPlacement(crop);
  return <Image source={{ uri }} cachePolicy="memory" accessibilityLabel="Foto profil pegawai"
    style={{ position: 'absolute', width: size, height: size, left, top }}
    contentFit="cover" contentPosition={{ left: positionX, top: positionY }} onLoad={onLoad} onError={onError} />;
}

export function CardPhotoEditor({ photo, aspectRatio, initialCrop, onClose, onSave }: {
  photo: string; aspectRatio: number; initialCrop: CardPhotoCrop; onClose: () => void;
  onSave: (crop: CardPhotoCrop) => Promise<void>;
}) {
  const { s } = useUi();
  const styles = useStyles();
  const [crop, setCrop] = useState(initialCrop);
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [image, setImage] = useState<{ width: number; height: number }>();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const liveCrop = useRef(initialCrop);
  const dragStart = useRef<{ crop: CardPhotoCrop; x: number; y: number }>(null);
  const saveInProgress = useRef(false);
  const { width: horizontal, height: vertical } = image && frame.width > 0 && frame.height > 0
    ? cardPhotoOverflow(frame, image, crop.zoom) : { width: 0, height: 0 };

  function updateCrop(next: CardPhotoCrop) {
    liveCrop.current = next;
    setCrop(next);
  }

  function startDrag({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) {
    dragStart.current = { crop: liveCrop.current, x: pageX, y: pageY };
  }

  function drag({ nativeEvent: { pageX, pageY, touches } }: GestureResponderEvent) {
    const start = dragStart.current;
    if (!start || saving || touches?.length > 1) return;
    updateCrop(moveCardPhoto(start.crop, { width: horizontal, height: vertical }, pageX - start.x, pageY - start.y));
  }

  function onLayout({ nativeEvent: { layout: { width, height } } }: LayoutChangeEvent) {
    setFrame({ width, height });
  }

  function move(dx: number, dy: number) {
    updateCrop(moveCardPhoto(liveCrop.current, { width: horizontal, height: vertical }, dx, dy));
  }

  function zoom(delta: number) {
    updateCrop({ ...liveCrop.current, zoom: Math.min(maximumCardPhotoZoom, Math.max(1, liveCrop.current.zoom + delta)) });
  }

  async function save() {
    if (!image || saveInProgress.current) return;
    saveInProgress.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      await onSave(liveCrop.current);
    } catch {
      setSaveFailed(true);
      setSaving(false);
      saveInProgress.current = false;
      return;
    }
    onClose();
  }

  function close() {
    if (!saveInProgress.current) onClose();
  }

  return <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
    <SafeAreaView style={styles.backdrop} accessibilityViewIsModal>
      <ScrollView style={styles.dialog} contentContainerStyle={styles.body} bounces={false}>
        <Text style={s.section} accessibilityRole="header">Edit posisi foto</Text>
        <Text style={s.body}>Geser foto di dalam bingkai. Perbesar foto jika perlu menyesuaikan posisi.</Text>
        <View onStartShouldSetResponder={() => !saving && (horizontal > 0.5 || vertical > 0.5)}
          onResponderGrant={startDrag} onResponderMove={drag} onResponderTerminationRequest={() => false}
          onLayout={onLayout} style={[styles.frame, { aspectRatio }, webDragStyle]}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <CardPortraitImage uri={photo} crop={crop} onLoad={({ source }) => {
              if (source.width > 0 && source.height > 0) setImage({ width: source.width, height: source.height });
              setPhotoFailed(false);
            }} onError={() => { setImage(undefined); setPhotoFailed(true); }} />
          </View>
        </View>
        <View style={styles.controls}>
          <IconButton icon="arrow-back-outline" label="Geser foto ke kiri" disabled={saving || horizontal <= 0.5} onPress={() => move(-16, 0)} />
          <IconButton icon="arrow-up-outline" label="Geser foto ke atas" disabled={saving || vertical <= 0.5} onPress={() => move(0, -16)} />
          <IconButton icon="arrow-down-outline" label="Geser foto ke bawah" disabled={saving || vertical <= 0.5} onPress={() => move(0, 16)} />
          <IconButton icon="arrow-forward-outline" label="Geser foto ke kanan" disabled={saving || horizontal <= 0.5} onPress={() => move(16, 0)} />
        </View>
        <View style={styles.controls}>
          <IconButton icon="remove-outline" label="Perkecil foto" disabled={saving || !image || crop.zoom <= 1} onPress={() => zoom(-0.25)} />
          <Text style={s.label}>{Math.round(crop.zoom * 100)}%</Text>
          <IconButton icon="add-outline" label="Perbesar foto" disabled={saving || !image || crop.zoom >= maximumCardPhotoZoom} onPress={() => zoom(0.25)} />
          <IconButton icon="refresh-outline" label="Kembalikan posisi awal" disabled={saving || !image}
            onPress={() => updateCrop(defaultCardPhotoCrop)} />
        </View>
        {photoFailed && <Notice tone="red">Foto profil belum bisa dimuat.</Notice>}
        {saveFailed && <Notice tone="red">Posisi foto belum bisa disimpan. Coba lagi.</Notice>}
        <View style={s.row}>
          <View style={s.flex}><Button label="Batal" variant="outline" disabled={saving} onPress={close} /></View>
          <View style={s.flex}><Button label="Simpan" busy={saving} disabled={!image} onPress={() => void save()} /></View>
        </View>
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const webDragStyle = Platform.OS === 'web' ? { touchAction: 'none', cursor: 'grab' } as ViewStyle : undefined;

const useStyles = createThemeHook((colors) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', alignItems: 'center', padding: 16 },
  dialog: { width: '100%', maxWidth: 400, flexGrow: 0, flexShrink: 1, borderRadius: 20, backgroundColor: colors.paper },
  body: { padding: 17, gap: 12 },
  frame: { width: '100%', maxWidth: 216, alignSelf: 'center', borderRadius: 11, backgroundColor: colors.sky, overflow: 'hidden' },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 9 },
}));
