import { File as LocalFile } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import type { Upload } from './api';

const compressionSteps = [
  { maxEdge: 1280, quality: 0.65 },
  { maxEdge: 960, quality: 0.55 },
  { maxEdge: 640, quality: 0.45 },
];

export function photoSize(photo: Upload) {
  if (Platform.OS === 'web') return photo.file?.size ?? 0;
  return new LocalFile(photo.uri).size;
}

export function discardTemporaryPhoto(uri: string) {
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

export async function compressPhotoAsJpeg(source: string, name: string, maxBytes: number) {
  for (const { maxEdge, quality } of compressionSteps) {
    const uri = await saveSmallerJpeg(source, maxEdge, quality);
    let accepted = false;
    try {
      const type = 'image/jpeg';
      const blob = Platform.OS === 'web' ? await (await fetch(uri)).blob() : undefined;
      const file = blob ? new File([blob], name, { type }) : undefined;
      const candidate = { uri, name, type, file };
      const bytes = photoSize(candidate);
      accepted = bytes > 0 && bytes <= maxBytes;
      if (accepted) return { ...candidate, bytes };
    } finally {
      if (!accepted) discardTemporaryPhoto(uri);
    }
  }
}
