import { Stack, useRootNavigationState } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { StartupScreen } from '@/components/startup-screen';
import { AppErrorBoundary } from '@/components/app-error-boundary';
import { useAttendancePushNavigation } from '@/hooks/use-attendance-push';
import { watchForMockLocationOnResume } from '@/lib/location';
import { SessionProvider, useSession } from '@/lib/session';
import { AppThemeProvider, darkColors, lightColors, useDarkMode } from '@/lib/theme';

export const unstable_settings = { anchor: 'beranda' };

const minimumSplashDuration = 1500;

if (Platform.OS !== 'web') {
  void SplashScreen.preventAutoHideAsync().catch(() => undefined);
}

function hideNativeSplash() {
  if (Platform.OS !== 'web') SplashScreen.hide();
}

function Navigator() {
  const { loading, signedIn } = useSession();
  const dark = useDarkMode();
  const { bg } = dark ? darkColors : lightColors;
  const [minimumElapsed, setMinimumElapsed] = useState(false);
  const navigationReady = Boolean(useRootNavigationState()?.key);
  useAttendancePushNavigation(signedIn && !loading && minimumElapsed && navigationReady);
  useEffect(() => {
    const timer = setTimeout(() => setMinimumElapsed(true), minimumSplashDuration);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(bg).catch(() => undefined);
    if (Platform.OS === 'web') document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [bg, dark]);

  if (loading || !minimumElapsed) return <StartupScreen onLayout={hideNativeSplash} />;

  return <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: bg } }}>
      <Stack.Protected guard={signedIn} redirectTo="/">
        <Stack.Screen name="beranda" />
        <Stack.Screen name="notifikasi" />
        <Stack.Screen name="presensi" />
        <Stack.Screen name="riwayat" />
        <Stack.Screen name="detail-presensi/[id]" />
        <Stack.Screen name="jadwal" />
        <Stack.Screen name="pengajuan" />
        <Stack.Screen name="form-pengajuan" />
        <Stack.Screen name="akun" />
        <Stack.Screen name="pengaturan-privasi" />
        <Stack.Screen name="profil" />
        <Stack.Screen name="ubah-kata-sandi" />
        <Stack.Screen name="tutorial" />
        <Stack.Screen name="face-recognition" />
        <Stack.Screen name="kartu-pegawai" />
      </Stack.Protected>
      <Stack.Screen name="kebijakan-privasi" />
      <Stack.Screen name="foto-manual" />
      <Stack.Protected guard={!signedIn} redirectTo="/beranda">
        <Stack.Screen name="index" />
      </Stack.Protected>
    </Stack>
  </ThemeProvider>;
}

export default function RootLayout() {
  useEffect(watchForMockLocationOnResume, []);
  return <AppThemeProvider><SessionProvider><AppErrorBoundary><Navigator /></AppErrorBoundary></SessionProvider></AppThemeProvider>;
}
