import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GuideTour } from '@/components/guide-tour';
import { Icon, Screen, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { type UsageGuide, usageGuides } from '@/lib/usage-guides';

export default function TutorialScreen() {
  const { s, colors } = useUi();
  const styles = useStyles();
  const [selected, setSelected] = useState<UsageGuide>();

  return <Screen title="Panduan penggunaan" backTo="/akun">
    <Text style={s.body}>Pilih panduan untuk berlatih langkah demi langkah.</Text>
    <View style={styles.list}>
      {usageGuides.map((guide, index) => (
        <Pressable key={guide.id} accessibilityRole="button"
          accessibilityLabel={`${index + 1}. ${guide.title}, ${guide.steps.length} langkah`}
          onPress={() => setSelected(guide)}
          style={({ pressed }) => [styles.row, index > 0 && styles.divider, pressed && styles.pressed]}>
          <View style={styles.number}><Text style={styles.numberText}>{index + 1}</Text></View>
          <View style={s.flex}>
            <Text style={s.title}>{guide.title}</Text>
            <Text style={s.body}>{guide.steps.length} langkah</Text>
          </View>
          <Icon name="chevron-forward" size={19} color={colors.blue} />
        </Pressable>
      ))}
    </View>
    {selected && <GuideTour guide={selected} onClose={() => setSelected(undefined)} />}
  </Screen>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  list: { borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, overflow: 'hidden' },
  row: { minHeight: 74, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  pressed: { backgroundColor: colors.bg },
  number: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: colors.blue, fontWeight: '800', fontSize: 15 },
}));
