import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { DevicePushToken, NotificationResponse } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { apiUrl, request } from '@/lib/api';

function androidPushConfigured() {
  return Platform.OS === 'android'
    && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient
    && Constants.expoConfig?.extra?.presensiPushEnabled === true;
}

export function useAttendancePushRegistration(accessToken?: string) {
  useEffect(() => {
    if (!accessToken || !androidPushConfigured()) return;

    const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) return;

    const controller = new AbortController();
    const { signal } = controller;
    let dispose: (() => void) | undefined;

    void import('expo-notifications').then(async (notifications) => {
      if (signal.aborted) return;
      await notifications.setNotificationChannelAsync('presensi', {
        name: 'Persetujuan Presensi',
        importance: notifications.AndroidImportance.HIGH,
      });
      if (signal.aborted) return;

      let registered: string | null | undefined;
      let pending = Promise.resolve();

      function sync(requestPermission: boolean, devicePushToken?: DevicePushToken) {
        pending = pending.then(async () => {
          if (signal.aborted) return;

          let permission = await notifications.getPermissionsAsync();
          if (requestPermission && permission.status === 'undetermined' && !signal.aborted) {
            permission = await notifications.requestPermissionsAsync();
          }
          if (signal.aborted) return;
          if (!permission.granted) {
            if (registered !== null) {
              await request('/push-token', { method: 'DELETE', signal }, accessToken);
              registered = null;
            }
            return;
          }

          if (registered && !devicePushToken) return;
          const { data: token } = await notifications.getExpoPushTokenAsync({ projectId, devicePushToken });
          if (signal.aborted || token === registered) return;

          await request('/push-token', { method: 'PUT', body: { expo_push_token: token }, signal }, accessToken);
          registered = token;
        }).catch(() => undefined);
      }

      sync(true);
      const tokenListener = notifications.addPushTokenListener((nativeToken) => sync(false, nativeToken));
      const appState = AppState.addEventListener('change', (state) => {
        if (state === 'active') sync(false);
      });

      dispose = () => {
        tokenListener.remove();
        appState.remove();
      };
    }).catch(() => undefined);

    return () => {
      controller.abort();
      dispose?.();
    };
  }, [accessToken]);
}

export function useAttendancePushNavigation(ready: boolean) {
  useEffect(() => {
    if (!ready || !androidPushConfigured()) return;
    let active = true;
    let dispose: (() => void) | undefined;

    void import('expo-notifications').then((notifications) => {
      if (!active) return;

      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });

      function openNotification(response: NotificationResponse) {
        if (!active || response.actionIdentifier !== notifications.DEFAULT_ACTION_IDENTIFIER) return;

        const { identifier, content } = response.notification.request;
        const { type, event, status, month } = content.data ?? {};
        if (type !== 'attendance_confirmation' && type !== 'attendance_face_review') return;

        if (event === 'submitted' && status === 'pending') {
          const page = type === 'attendance_face_review' ? 'persetujuan-foto-presensi' : 'persetujuan-presensi';
          const webUrl = apiUrl.replace(/\/api\/v1$/, '');
          void Linking.openURL(webUrl + '/backoffice/' + page).catch(() => undefined);
        } else if (event === 'reviewed' && (status === 'approved' || status === 'rejected')) {
          router.push({
            pathname: '/riwayat',
            params: { month: typeof month === 'string' ? month : '', notification: identifier },
          });
        }

        notifications.clearLastNotificationResponse();
      }

      const responseListener = notifications.addNotificationResponseReceivedListener(openNotification);
      const initial = notifications.getLastNotificationResponse();
      if (initial) openNotification(initial);

      dispose = () => {
        responseListener.remove();
        notifications.setNotificationHandler(null);
      };
    }).catch(() => undefined);

    return () => {
      active = false;
      dispose?.();
    };
  }, [ready]);
}
