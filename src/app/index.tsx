import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, Button, Field, Icon, Notice, useUi } from '@/components/ppnpn-ui';
import { lightColors, useDarkMode } from '@/lib/theme';
import { errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

const hero = require('../../assets/illustrations/bekno-login-airport.svg');
const lightHero = require('../../assets/illustrations/bekno-login-airport-light.svg');
const officers = require('../../assets/illustrations/bekno-login-officers.svg');
const heroAccents = require('../../assets/illustrations/bekno-login-accents.svg');
const lightHeroAccents = require('../../assets/illustrations/bekno-login-accents-light.svg');
const runway = require('../../assets/illustrations/bekno-login-runway.svg');

export default function LoginScreen() {
  const { colors, s } = useUi();
  const dark = useDarkMode();
  const styles = dark ? darkStyles : lightStyles;
  const wide = useWindowDimensions().width >= 900;
  const artPosition = wide ? { left: '76%', top: '50%' } as const : 'bottom';
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (busy) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) {
      setError('Masukkan alamat email yang valid dan kata sandi.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signIn(email.trim(), password);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <SafeAreaView style={styles.page}>
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={s.flex} contentContainerStyle={[styles.scroll, wide && styles.wideScroll]}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.frame, wide && styles.wideFrame]}>
          <View style={[styles.hero, wide && styles.wideHero]}>
            <View style={wide && StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
              <View style={wide ? styles.wideHeroArt : styles.heroArt}>
                <Image source={dark ? hero : lightHero} style={StyleSheet.absoluteFill} contentFit="cover"
                  contentPosition={artPosition} loading="eager" accessible={false} />
                <Image source={officers} style={StyleSheet.absoluteFill} contentFit="cover"
                  contentPosition={artPosition} loading="eager" accessible={false} />
              </View>
              <Image source={dark ? heroAccents : lightHeroAccents} style={StyleSheet.absoluteFill} contentFit="fill" accessible={false} />
            </View>
            <View style={styles.brand}><Brand /></View>
          </View>
          <View style={[styles.content, wide && styles.wideContent]}>
            <View style={styles.form}>
              <View style={styles.formHeader}>
                <Text style={styles.appLabel}>Manajemen Pegawai PPNPN</Text>
                <Text style={styles.headline} accessibilityRole="header">Masuk ke akun</Text>
              </View>
              <Field label="Alamat email" icon="mail-outline" placeholder="nama@email.com" value={email}
                onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
                keyboardAppearance={dark ? 'dark' : 'light'} />
              <Field label="Kata sandi" icon="lock-closed-outline" placeholder="Masukkan kata sandi" value={password}
                onChangeText={setPassword} autoCapitalize="none" autoComplete="current-password" secureTextEntry={!visible}
                keyboardAppearance={dark ? 'dark' : 'light'} onSubmitEditing={() => void submit()}
                end={<Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} hitSlop={9}
                  onPress={() => setVisible(!visible)} style={styles.eye}><Icon name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.mute} /></Pressable>} />
              {error ? <Notice tone="red">{error}</Notice> : null}
              <Button label="Masuk" icon="arrow-forward" onPress={() => void submit()} busy={busy} />
              <Pressable accessibilityRole="button" accessibilityLabel="Kendala presensi? Ambil foto"
                onPress={() => router.push('/foto-manual')} style={({ pressed }) => [styles.manualPhoto, pressed && { opacity: 0.7 }]}>
                <Icon name="camera-outline" size={19} color={colors.blue} />
                <Text style={styles.supportText}>Kendala presensi? <Text style={styles.manualLabel}>Ambil foto</Text></Text>
              </Pressable>
              <View style={styles.support}>
                <Icon name="help-circle-outline" size={18} color={colors.mute} />
                <Text style={styles.supportText}>Kendala masuk? Hubungi UPSDM.</Text>
              </View>
            </View>
            <View style={styles.footer}>
              <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
                <Image source={runway} style={styles.runway} contentFit="fill" accessible={false} />
              </View>
              <Text style={styles.footerText}>Kantor Bea Cukai Kuala Namu</Text>
              <Pressable accessibilityRole="link" onPress={() => router.push('/kebijakan-privasi')} style={styles.privacyLink}>
                <Text style={styles.manualLabel}>Kebijakan Privasi</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

type LoginPalette = {
  page: string; hero: string; heroBorder: string; form: string; border: string; headline: string;
  accent: string; muted: string; manual: string; divider: string; runwayOpacity: number;
};

const layout = StyleSheet.create({
  scroll: { flexGrow: 1 },
  wideScroll: { paddingHorizontal: 36, paddingVertical: 32, justifyContent: 'center' },
  frame: { width: '100%', maxWidth: 510, alignSelf: 'center' },
  wideFrame: { maxWidth: 1080, flexDirection: 'row', alignItems: 'stretch', gap: 26 },
  heroArt: { marginTop: 54, width: '100%', aspectRatio: 2 },
  wideHeroArt: { position: 'absolute', top: 42, bottom: 0, left: 0, right: 0 },
  brand: { position: 'absolute', top: 12, left: 18, right: 18 },
  content: { paddingHorizontal: 16, marginTop: -13 },
  wideContent: { width: 416, flexShrink: 0, paddingHorizontal: 0, justifyContent: 'center', marginTop: 0 },
  formHeader: { gap: 4, marginBottom: 3 },
  eye: { padding: 5 },
  footer: { alignItems: 'center', paddingTop: 17, minHeight: 112 },
  privacyLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
});

function loginStyles(palette: LoginPalette) {
  return { ...layout, ...StyleSheet.create({
    page: { flex: 1, backgroundColor: palette.page },
    hero: { backgroundColor: palette.hero, overflow: 'hidden' },
    wideHero: { flex: 1, minHeight: 480, borderRadius: 25, borderWidth: 1, borderColor: palette.heroBorder },
    form: { padding: 19, gap: 15, borderWidth: 1, borderColor: palette.border, borderRadius: 23, backgroundColor: palette.form },
    appLabel: { color: palette.accent, fontSize: 14, fontWeight: '700', lineHeight: 21 },
    headline: { color: palette.headline, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
    manualPhoto: { minHeight: 46, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: palette.manual,
      flexDirection: 'row', alignItems: 'center', gap: 9 },
    manualLabel: { color: palette.accent, fontWeight: '800', fontSize: 14 },
    support: { borderTopColor: palette.divider, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', paddingTop: 13, gap: 8 },
    supportText: { flex: 1, color: palette.muted, fontSize: 13, lineHeight: 19 },
    footerText: { fontSize: 13, color: palette.muted, fontWeight: '600', textAlign: 'center' },
    runway: { ...StyleSheet.absoluteFill, opacity: palette.runwayOpacity },
  }) };
}

const lightStyles = loginStyles({
  page: lightColors.paper, hero: lightColors.paper, heroBorder: lightColors.line, form: lightColors.paper,
  border: '#C9DAED', headline: lightColors.heading, accent: lightColors.blue, muted: lightColors.mute,
  manual: lightColors.sky, divider: lightColors.line, runwayOpacity: 0.44,
});

const darkStyles = loginStyles({
  page: '#08182C', hero: '#0A1D39', heroBorder: '#234566', form: '#11233C', border: '#44658B',
  headline: '#F6FAFF', accent: '#A7D0FA', muted: '#C3D3E6', manual: '#203D5D', divider: '#3C5878', runwayOpacity: 1,
});
