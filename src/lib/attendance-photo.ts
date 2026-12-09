import type { Upload } from './api';
import { compressPhotoAsJpeg, discardTemporaryPhoto, photoSize } from './photo-compression';

const maxPhotoBytes = 200 * 1024;

export function assertAttendancePhotoSize(photo: Upload) {
  const bytes = photoSize(photo);
  if (!bytes) throw new Error('Foto presensi tidak dapat dibaca. Silakan ambil ulang.');
  if (bytes > maxPhotoBytes) throw new Error('Ukuran foto presensi melebihi 200 KB. Silakan ambil ulang.');
}

export async function prepareAttendancePhoto(photo: Upload): Promise<Upload> {
  const bytes = photoSize(photo);
  if (!bytes) throw new Error('Foto presensi tidak dapat dibaca. Silakan ambil ulang.');
  if (bytes <= maxPhotoBytes) return photo;

  try {
    const compressed = await compressPhotoAsJpeg(photo.uri, photo.name, maxPhotoBytes);
    if (compressed) return compressed;
  } finally {
    discardTemporaryPhoto(photo.uri);
  }
  throw new Error('Foto belum dapat dikompres hingga 200 KB. Silakan ambil ulang.');
}
