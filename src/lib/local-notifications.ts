import { AppState, Platform } from 'react-native';

const channelId = 'presensi';

export const supportsLocalNotifications = Platform.OS === 'android' || Platform.OS === 'ios';
export type NotificationPermission = 'granted' | 'request' | 'settings';

type Notifications = typeof import('expo-notifications');

function permissionStatus(notifications: Notifications, permission: Awaited<ReturnType<Notifications['getPermissionsAsync']>>): NotificationPermission {
  if (permission.granted || permission.ios?.status === notifications.IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return permission.canAskAgain ? 'request' : 'settings';
}

async function prepareChannel(notifications: Notifications) {
  if (Platform.OS === 'android') {
    await notifications.setNotificationChannelAsync(channelId, {
      name: 'Notifikasi presensi',
      importance: notifications.AndroidImportance.HIGH,
    });
  }
}

export async function getLocalNotificationPermission(request = false) {
  const notifications = await import('expo-notifications');
  if (request) await prepareChannel(notifications);
  const permission = request ? await notifications.requestPermissionsAsync() : await notifications.getPermissionsAsync();
  return permissionStatus(notifications, permission);
}

export async function showLocalNotification() {
  if (!supportsLocalNotifications || AppState.currentState !== 'active') return;

  const notifications = await import('expo-notifications');
  const permission = await notifications.getPermissionsAsync();
  if (permissionStatus(notifications, permission) !== 'granted') return;

  await prepareChannel(notifications);
  if (AppState.currentState !== 'active') return;
  notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  await notifications.scheduleNotificationAsync({
    content: { title: 'Notifikasi presensi baru', body: 'Buka lonceng di Beranda untuk melihatnya.', sound: 'default' },
    trigger: Platform.OS === 'android' ? { channelId } : null,
  });
}
