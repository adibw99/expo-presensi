import { Image } from 'expo-image';

const icons = {
  home: require('../../assets/illustrations/home.svg'),
  calendar: require('../../assets/illustrations/calendar.svg'),
  clock: require('../../assets/illustrations/clock.svg'),
  camera: require('../../assets/illustrations/camera.svg'),
  confirmation: require('../../assets/illustrations/confirmation.svg'),
  folder: require('../../assets/illustrations/folder.svg'),
  profile: require('../../assets/illustrations/profile.svg'),
};

export type GalleryIconName = keyof typeof icons;

export function GalleryIcon({ name, size }: { name: GalleryIconName; size: number }) {
  return <Image source={icons[name]} style={{ width: size, height: size }} contentFit="contain" accessible={false} aria-hidden />;
}
