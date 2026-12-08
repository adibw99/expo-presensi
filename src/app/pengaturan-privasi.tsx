import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { Button, Card, IconTile, Notice, Screen, useUi } from '@/components/ppnpn-ui';
import { useSession } from '@/lib/session';

export default function PrivacySettingsScreen() {
  const { colors, s } = useUi();
  const { diagnosticConsent, setDiagnosticConsent } = useSession();
  const [error, setError] = useState('');

  function changeConsent(enabled: boolean) {
    setError('');
    try {
      setDiagnosticConsent(enabled);
    } catch {
      setError('Pengaturan laporan tidak dapat disimpan di perangkat.');
    }
  }

  return <Screen title="Pengaturan Privasi" backTo="/akun">
    <Card>
      <View style={s.row}>
        <IconTile name="bug-outline" tone="blue" />
        <Text style={[s.section, s.flex]} accessibilityRole="header">Laporan bug dan crash</Text>
      </View>
      <Text style={s.body}>Jika Anda memberi izin, aplikasi mengirim laporan gangguan secara otomatis ke KPPBC TMP B Kuala Namu untuk membantu penanganan masalah.</Text>
      <Text style={s.body}>Laporan mencakup identitas akun, merek dan tipe perangkat, versi sistem dan aplikasi, waktu kejadian, log teknis JavaScript, serta status respons API.</Text>
      <View style={s.spread}>
        <Text style={[s.title, s.flex]}>Izinkan pengiriman laporan</Text>
        <Switch accessibilityLabel="Izinkan pengiriman laporan bug dan crash" value={diagnosticConsent === true}
          disabled={diagnosticConsent === undefined} trackColor={{ false: colors.controlBorder, true: colors.primary }}
          onValueChange={changeConsent} />
      </View>
      {diagnosticConsent === undefined && <Text style={s.body} accessibilityLiveRegion="polite">Pengaturan tersedia setelah identitas akun dimuat.</Text>}
      {error ? <Notice tone="red">{error}</Notice> : null}
    </Card>
    <Button label="Baca Kebijakan Privasi" icon="shield-checkmark-outline" variant="outline" onPress={() => router.push('/kebijakan-privasi')} />
  </Screen>;
}
