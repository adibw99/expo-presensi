import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Notice, QueryStatus, Screen, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { kualaNamuLogo } from '@/constants/branding';
import { useApiQuery } from '@/hooks/use-api-query';
import { type Employee, type Envelope, errorMessage, mediaUrl } from '@/lib/api';
import { cardEmployeeType, cardOffice, printEmployeeCard } from '@/lib/employee-card';
import { initials } from '@/lib/format';

export default function EmployeeCardScreen() {
  const { s } = useUi();
  const styles = useStyles();
  const query = useApiQuery<Envelope<Employee>>('/me');
  const employee = query.data?.data;
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState('');
  const printInProgress = useRef(false);

  async function print() {
    if (!employee || printInProgress.current) return;
    printInProgress.current = true;
    setPrinting(true);
    setError('');
    try {
      await printEmployeeCard(employee);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      printInProgress.current = false;
      setPrinting(false);
    }
  }

  return <Screen title="Kartu Pegawai" backTo="/akun" refresh={query.refresh} refreshing={query.pending && Boolean(employee)}>
    <View style={styles.content}>
      <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(employee)} retry={query.refresh} />
      {employee && <>
        <View style={styles.card}>
          <View style={styles.header}>
            <Image source={kualaNamuLogo} style={styles.logo} contentFit="contain" accessibilityLabel="Logo Bea Cukai Kuala Namu" />
            <Text style={styles.office}>{cardOffice}</Text>
          </View>
          <Portrait employee={employee} />
          <View style={styles.identity}>
            <Text style={styles.name}>{employee.name}</Text>
            <Text style={styles.type}>{cardEmployeeType}</Text>
          </View>
        </View>
        <Text style={[s.body, styles.dimensions]}>Ukuran cetak 54 × 85,6 mm</Text>
        {error ? <Notice tone="red">{error}</Notice> : null}
        <Button label="Cetak kartu" icon="print-outline" busy={printing} disabled={query.pending || Boolean(query.error)} onPress={() => void print()} />
      </>}
    </View>
  </Screen>;
}

function Portrait({ employee }: { employee: Employee }) {
  const styles = useStyles();
  const uri = mediaUrl(employee.avatar_url);
  return <View style={styles.portrait}>
    <Text style={styles.initials}>{initials(employee.name)}</Text>
    {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory" accessibilityLabel="Foto profil pegawai" />}
  </View>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  content: { width: '100%', maxWidth: 360, alignSelf: 'center', gap: 14 },
  card: { width: '100%', maxWidth: 286, alignSelf: 'center', alignItems: 'center', backgroundColor: colors.paper,
    borderRadius: 23, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  header: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12, paddingHorizontal: 12 },
  logo: { width: 56, height: 28 },
  office: { color: colors.heading, fontSize: 11, fontWeight: '800', flex: 1 },
  portrait: { width: '46%', aspectRatio: 25 / 31, marginVertical: 21, borderRadius: 12, backgroundColor: colors.sky,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { color: colors.blue, fontSize: 36, fontWeight: '800' },
  identity: { alignSelf: 'stretch', paddingHorizontal: 15, paddingVertical: 20, gap: 5, borderTopWidth: 5,
    borderColor: colors.gold, backgroundColor: colors.deepBlue },
  name: { color: colors.onBlue, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  type: { color: colors.onBlueMuted, fontSize: 14, textAlign: 'center' },
  dimensions: { textAlign: 'center' },
}));
