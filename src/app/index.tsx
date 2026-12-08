import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, Button, Field, Icon, Notice, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function LoginScreen() {
  const { colors, s } = useUi();
  const styles = useStyles();
  const wide = useWindowDimensions().width >= 850;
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
      <ScrollView style={s.flex} contentContainerStyle={[styles.scroll, wide && styles.wideScroll]} keyboardShouldPersistTaps="handled">
        <View style={styles.frame}>
          <View style={styles.header}>
            <Brand />
            {wide && <View style={styles.office}><Icon name="location-outline" size={17} color={colors.blue} /><Text style={styles.officeText}>Deli Serdang, Sumatera Utara</Text></View>}
          </View>
          <View style={styles.panel}>
            <View style={[styles.form, wide && styles.wideForm]}>
              <View style={styles.formHeader}>
                <Text style={styles.appLabel}>Manajemen Pegawai PPNPN</Text>
                <Text style={s.headline} accessibilityRole="header">Masuk ke akun</Text>
              </View>
              <Field label="Alamat email" icon="mail-outline" placeholder="nama@email.com" value={email}
                onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
              <Field label="Kata sandi" icon="lock-closed-outline" placeholder="Masukkan kata sandi" value={password}
                onChangeText={setPassword} autoCapitalize="none" autoComplete="current-password" secureTextEntry={!visible} onSubmitEditing={() => void submit()}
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
          </View>
          <View style={styles.footer}>
            <Text style={styles.footerText}>Kantor Bea Cukai Kuala Namu</Text>
            <Pressable accessibilityRole="link" onPress={() => router.push('/kebijakan-privasi')} style={styles.privacyLink}>
              <Text style={styles.manualLabel}>Kebijakan Privasi</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12 },
  wideScroll: { paddingHorizontal: 36, paddingVertical: 28, justifyContent: 'center' },
  frame: { width: '100%', maxWidth: 550, alignSelf: 'center', gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 51 },
  office: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  officeText: { color: colors.mute, fontSize: 13, fontWeight: '600' },
  panel: { overflow: 'hidden', borderWidth: 1, borderColor: colors.line, borderRadius: 24, backgroundColor: colors.paper },
  form: { padding: 20, gap: 16 },
  wideForm: { paddingVertical: 26 },
  formHeader: { gap: 5, marginBottom: 2 },
  appLabel: { color: colors.blue, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  eye: { padding: 5 },
  manualPhoto: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.sky, flexDirection: 'row', alignItems: 'center', gap: 9 },
  manualLabel: { color: colors.blue, fontWeight: '800' },
  support: { borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', paddingTop: 13, gap: 8 },
  supportText: { flex: 1, color: colors.mute, fontSize: 13 },
  footer: { alignItems: 'center' },
  footerText: { fontSize: 12, color: colors.mute, fontWeight: '600' },
  privacyLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
}));
