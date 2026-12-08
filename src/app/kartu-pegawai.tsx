import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EmployeeCardPreview } from '@/components/employee-card-preview';
import { Button, Notice, QueryStatus, Screen, useUi } from '@/components/ppnpn-ui';
import { useApiQuery } from '@/hooks/use-api-query';
import { type Employee, type Envelope, errorMessage } from '@/lib/api';
import { cardHeight, cardWidth, printEmployeeCard } from '@/lib/employee-card';

export default function EmployeeCardScreen() {
  const { s } = useUi();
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
        <EmployeeCardPreview employee={employee} />
        <Text style={[s.body, styles.dimensions]}>Ukuran cetak {cardWidth} × {String(cardHeight).replace('.', ',')} mm per sisi</Text>
        {error ? <Notice tone="red">{error}</Notice> : null}
        <Button label="Cetak kartu" icon="print-outline" busy={printing} disabled={query.pending || Boolean(query.error)} onPress={() => void print()} />
      </>}
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 360, alignSelf: 'center', gap: 14 },
  dimensions: { textAlign: 'center' },
});
