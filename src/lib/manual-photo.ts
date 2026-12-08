import type { ComponentRef } from 'react';
import type { View } from 'react-native';

export type ManualPhotoStamp = {
  address: string;
  coordinates?: string;
  dateTime: string;
};

export type ManualPhotoExport = {
  frame: ComponentRef<typeof View>;
  uri: string;
  name: string;
  stamp: ManualPhotoStamp;
};

export const manualPhotoWidth = 360;
export const manualPhotoHeight = 450;
export const manualPhotoScale = 3;
export const manualPhotoCredit = 'Presensi PPNPN · Bea Cukai Kuala Namu';

export const manualPhotoStampStyle = {
  panel: {
    backgroundColor: 'rgba(7, 19, 34, 0.82)',
    borderLeftColor: '#F8C94A',
    borderLeftWidth: 3,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 4,
  },
  address: { color: '#FFFFFF', fontSize: 14, lineHeight: 19, fontWeight: '700' },
  metadata: { color: '#F0F6FD', fontSize: 12, lineHeight: 17, fontWeight: '400' },
  credit: { color: '#F8D579', fontSize: 11, lineHeight: 16, fontWeight: '800' },
} as const;
