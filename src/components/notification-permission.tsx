import { useEffect, useState } from 'react';
import { AppState, Linking, Text } from 'react-native';

import { Button, Card, Notice, useUi } from '@/components/ppnpn-ui';
import { getLocalNotificationPermission, type NotificationPermission, supportsLocalNotifications } from '@/lib/local-notifications';

export function NotificationPermissionCard() {
  if (!supportsLocalNotifications) return null;
  return <DevicePermission />;
}

function DevicePermission() {
  const { s } = useUi();
  const [permission, setPermission] = useState<NotificationPermission>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function updatePermission() {
      try {
        const updated = await getLocalNotificationPermission();
        if (mounted) {
          setPermission(updated);
          setError(false);
        }
      } catch {
        if (mounted) setError(true);
      }
    }
    void updatePermission();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void updatePermission();
    });
    return () => {
      mounted = false;
      listener.remove();
    };
  }, []);

  async function enable() {
    setBusy(true);
    setError(false);
    try {
      if (permission === 'settings') await Linking.openSettings();
      else setPermission(await getLocalNotificationPermission(true));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (permission === 'granted' || (!permission && !error)) return null;
  return <Card>
    <Text style={s.body}>Terima pemberitahuan di HP saat Beranda menemukan notifikasi baru.</Text>
    {error && <Notice tone="red">Izin notifikasi gagal diperiksa. Coba lagi.</Notice>}
    <Button label={permission === 'settings' ? 'Buka pengaturan notifikasi' : 'Izinkan notifikasi di HP'}
      icon="notifications-outline" variant="outline" busy={busy} onPress={() => void enable()} />
  </Card>;
}
