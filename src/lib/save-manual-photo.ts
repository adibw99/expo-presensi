import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { PixelRatio, Platform } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';

import { type ManualPhotoExport, manualPhotoHeight, manualPhotoScale, manualPhotoWidth } from './manual-photo';

export async function saveManualPhoto({ frame, name }: ManualPhotoExport) {
  const scale = manualPhotoScale / PixelRatio.get();
  const jpeg = await captureRef(frame, {
    format: 'jpg',
    quality: 0.94,
    result: 'tmpfile',
    fileName: name,
    width: manualPhotoWidth * scale,
    height: manualPhotoHeight * scale,
  });
  try {
    if (Platform.OS === 'ios' || (Platform.OS === 'android' && Number(Platform.Version) < 30)) {
      const permission = await requestPermissionsAsync(true);
      if (!permission.granted) throw new Error('Izinkan aplikasi menyimpan foto melalui pengaturan perangkat.');
    }
    await Asset.create(jpeg);
  } finally {
    releaseCapture(jpeg);
  }
  return 'Foto tersimpan di galeri perangkat.';
}
