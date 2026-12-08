import * as Location from 'expo-location';
import { AppState, BackHandler, Platform, ToastAndroid } from 'react-native';

const mockLocationMessage = 'Lokasi tiruan terdeteksi. Matikan lokasi tiruan dan buka kembali aplikasi.';

async function withDeadline<T>(promise: Promise<T>, milliseconds: number, error: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(error)), milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function readPosition(accuracy: Location.Accuracy) {
  const position = Platform.OS === 'web'
    ? new Promise<Location.LocationObject>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: accuracy > Location.Accuracy.Balanced,
        maximumAge: 0,
      });
    })
    : Location.getCurrentPositionAsync({ accuracy });
  return withDeadline(
    position,
    20_000,
    'GPS belum memperoleh lokasi. Pindah ke area terbuka lalu coba lagi.',
  );
}

function exitIfLocationIsMocked(position: Location.LocationObject) {
  if (position.mocked !== true) return false;
  if (Platform.OS === 'android' && (AppState.currentState ?? 'active') === 'active') {
    ToastAndroid.show(mockLocationMessage, ToastAndroid.LONG);
    BackHandler.exitApp();
  }
  return true;
}

export async function getCurrentLocation() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error('Izinkan akses lokasi melalui pengaturan perangkat atau browser.');
  if (!(await Location.hasServicesEnabledAsync())) throw new Error('Aktifkan layanan lokasi perangkat, lalu coba lagi.');
  const position = await readPosition(Location.Accuracy.High);
  if (exitIfLocationIsMocked(position)) throw new Error(mockLocationMessage);
  return position;
}

export function watchForMockLocationOnResume() {
  if (Platform.OS !== 'android') return;
  let checkSequence = 0;

  async function check(isForeground: boolean) {
    const sequence = ++checkSequence;
    if (!isForeground) return;
    try {
      const permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted || sequence !== checkSequence || !(await Location.hasServicesEnabledAsync())) return;
      if (sequence !== checkSequence) return;

      const position = await readPosition(Location.Accuracy.Balanced);
      if (sequence === checkSequence) exitIfLocationIsMocked(position);
    } catch {
      // If GPS is unavailable, the next foreground check or location request can retry.
    }
  }

  const subscription = AppState.addEventListener('change', (state) => { void check(state === 'active'); });
  void check((AppState.currentState ?? 'active') === 'active');
  return () => {
    checkSequence += 1;
    subscription.remove();
  };
}

export async function getLocationAddress(coordinates: Pick<Location.LocationObjectCoords, 'latitude' | 'longitude'>) {
  if (Platform.OS === 'web') return undefined;

  try {
    const [address] = await withDeadline(
      Location.reverseGeocodeAsync(coordinates),
      5000,
      'Alamat tidak ditemukan.',
    );
    if (!address) return undefined;
    if (address.formattedAddress?.trim()) return address.formattedAddress.replace(/\s+/g, ' ').trim();

    const street = [address.street, address.streetNumber].filter(Boolean).join(' ');
    const parts = [street || address.name, address.district, address.city, address.subregion, address.region, address.postalCode, address.country]
      .map((part) => part?.trim())
      .filter(Boolean);
    return [...new Set(parts)].join(', ') || undefined;
  } catch {
    return undefined;
  }
}
