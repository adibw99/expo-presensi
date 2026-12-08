import { File as LocalFile } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import type { Upload } from './api';

const maxPhotoBytes = 200 * 1024;
const compressionSteps = [
  { maxEdge: 1280, quality: 0.65 },
  { maxEdge: 960, quality: 0.55 },
  { maxEdge: 640, quality: 0.45 },
];

function photoSize(photo: Upload) {
  if (Platform.OS === 'web') return photo.file?.size ?? 0;
  return new LocalFile(photo.uri).size;
}

export function assertAttendancePhotoSize(photo: Upload) {
  const bytes = photoSize(photo);
  if (!bytes) throw new Error('Foto presensi tidak dapat dibaca. Silakan ambil ulang.');
  if (bytes > maxPhotoBytes) throw new Error('Ukuran foto presensi melebihi 200 KB. Silakan ambil ulang.');
}

function discardTemporaryPhoto(uri: string) {
  if (Platform.OS === 'web') {
    if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
    return;
  }
  try {
    new LocalFile(uri).delete();
  } catch {
    // The cache may already have been cleared.
  }
}

async function saveSmallerJpeg(uri: string, maxEdge: number, quality: number) {
  const context = ImageManipulator.manipulate(uri, { maxWidth: maxEdge, maxHeight: maxEdge });
  try {
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: quality });
      return result.uri;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

export async function prepareAttendancePhoto(photo: Upload): Promise<Upload> {
  const bytes = photoSize(photo);
  if (!bytes) throw new Error('Foto presensi tidak dapat dibaca. Silakan ambil ulang.');
  if (bytes <= maxPhotoBytes) return photo;

  try {
    for (const { maxEdge, quality } of compressionSteps) {
      const uri = await saveSmallerJpeg(photo.uri, maxEdge, quality);
      let accepted = false;
      try {
        const blob = Platform.OS === 'web' ? await (await fetch(uri)).blob() : undefined;
        const file = blob ? new File([blob], photo.name, { type: photo.type }) : undefined;
        const candidate = { ...photo, uri, file };
        const size = photoSize(candidate);
        accepted = size > 0 && size <= maxPhotoBytes;
        if (accepted) return candidate;
      } finally {
        if (!accepted) discardTemporaryPhoto(uri);
      }
    }
  } finally {
    discardTemporaryPhoto(photo.uri);
  }
  throw new Error('Foto belum dapat dikompres hingga 200 KB. Silakan ambil ulang.');
}
