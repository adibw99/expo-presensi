import { useState, type PropsWithChildren } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GalleryIcon } from '@/components/gallery-artwork';
import { Brand, Button, Icon, IconButton, IconTile, PunchTimes, Tag, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import type { GuideStep, UsageGuide } from '@/lib/usage-guides';

export function GuideTour({ guide, onClose }: { guide: UsageGuide; onClose: () => void }) {
  const { colors, s } = useUi();
  const styles = useStyles();
  const [index, setIndex] = useState(-1);
  const step = guide.steps[index];
  const last = index + 1 === guide.steps.length;

  function advance() {
    if (last) onClose();
    else setIndex(index + 1);
  }

  return <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
    {step ? <SafeAreaView style={styles.stage} accessibilityViewIsModal>
      <View style={styles.stageTint} pointerEvents="none" />
      <View style={styles.stageBar}>
        <View style={s.flex}>
          <Text style={styles.mode}>Mode latihan</Text>
          <Text style={s.title}>{guide.title}</Text>
        </View>
        <IconButton icon="close-outline" label="Tutup panduan" onPress={onClose} />
      </View>
      <ScrollView key={index} style={s.flex} contentContainerStyle={styles.scrollContent}>
        <Dimmed>
          <View style={styles.mockHeader}>
            {step.screen === 'Beranda' ? <Brand /> : <>
              <Icon name="arrow-back" size={19} color={colors.blue} />
              <Text style={[s.title, s.flex]}>{step.screen}</Text>
            </>}
          </View>
          <GuideContext guide={guide} step={step} />
        </Dimmed>
        <GuideHighlight target={step.target} onPress={advance} />
        <View style={styles.tip}>
          <View style={styles.pointer} pointerEvents="none" />
          <View style={s.spread}>
            <Text style={[styles.mode, s.flex]} accessibilityLiveRegion="polite">Langkah {index + 1} dari {guide.steps.length}</Text>
            {index > 0 && <IconButton icon="arrow-back-outline" label="Langkah sebelumnya" onPress={() => setIndex(index - 1)} />}
          </View>
          <View style={styles.progress} aria-hidden>
            <View style={[styles.progressFill, { width: `${((index + 1) / guide.steps.length) * 100}%` }]} />
          </View>
          <Text style={s.section} accessibilityRole="header">{step.title}</Text>
          <Text style={s.body}>{step.instructions}</Text>
          <View style={s.row}>
            <View style={s.flex}><Button label="Lewati" variant="outline" onPress={onClose} /></View>
            <View style={s.flex}><Button label={last ? 'Selesai' : 'Lanjut'} onPress={advance} /></View>
          </View>
        </View>
      </ScrollView>
      {(step.screen === 'Beranda' || step.screen === 'Presensi' || step.screen === 'Pengajuan') && <Dimmed>
        <View style={styles.previewNav}>
          <GalleryIcon name="home" size={22} />
          <GalleryIcon name="clock" size={22} />
          <GalleryIcon name="camera" size={28} />
          <GalleryIcon name="folder" size={22} />
          <GalleryIcon name="profile" size={22} />
        </View>
      </Dimmed>}
    </SafeAreaView> : <SafeAreaView style={styles.welcomeBackdrop} accessibilityViewIsModal>
      <ScrollView style={styles.welcomeSheet} contentContainerStyle={styles.welcomeContent} bounces={false}>
        <View style={styles.illustration}><GalleryIcon name={guide.illustration} size={96} /></View>
        <Text style={s.section} accessibilityRole="header">{guide.title}</Text>
        <Text style={s.body}>{guide.description}</Text>
        <Text style={s.body}>Mode latihan memakai data contoh. Ketuk bagian yang disorot atau tombol Lanjut.</Text>
        <View style={s.row}>
          <View style={s.flex}><Button label="Nanti" variant="outline" onPress={onClose} /></View>
          <View style={s.flex}><Button label="Mulai panduan" onPress={advance} /></View>
        </View>
      </ScrollView>
    </SafeAreaView>}
  </Modal>;
}

function Dimmed({ children }: PropsWithChildren) {
  const styles = useStyles();
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
    {children}
    <View style={styles.stageTint} />
  </View>;
}

function GuideContext({ guide, step }: { guide: UsageGuide; step: GuideStep }) {
  const { s } = useUi();
  const styles = useStyles();
  if (guide.id === 'presensi') {
    return <View style={styles.context}>
      <View style={s.spread}><Text style={[s.title, s.flex]}>Presensi hari ini</Text><Tag tone="gold">WFO</Tag></View>
      <PunchTimes start={step.examplePunch?.start} end={step.examplePunch?.end} />
    </View>;
  }
  if (step.screen === 'Beranda') {
    return <View style={styles.context}>
      <Text style={s.title}>Layanan pegawai</Text>
      <View style={s.row}>
        <IconTile name="calendar-outline" /><Text style={[s.body, s.flex]}>Jadwal kerja</Text>
        <IconTile name="time-outline" tone="green" /><Text style={[s.body, s.flex]}>Riwayat presensi</Text>
      </View>
    </View>;
  }
  if (step.screen === 'Pengajuan') {
    const confirmation = guide.id === 'konfirmasi';
    return <View style={styles.context}>
      <View style={styles.segments}>
        <Text style={[styles.segment, !confirmation && styles.selectedSegment]}>Cuti dan izin</Text>
        <Text style={[styles.segment, confirmation && styles.selectedSegment]}>Konfirmasi presensi</Text>
      </View>
      {confirmation && <View style={s.spread}>
        <Icon name="chevron-back" size={16} />
        <Text style={s.label}>Desember 2026</Text>
        <Icon name="chevron-forward" size={16} />
      </View>}
      {step.examplePunch && <PunchTimes start={step.examplePunch.start} end={step.examplePunch.end} />}
    </View>;
  }
  return null;
}

function GuideHighlight({ target, onPress }: { target: GuideStep['target']; onPress: () => void }) {
  const { colors, s } = useUi();
  const styles = useStyles();
  if (!target.detail && !target.badge && !target.fields) {
    return <View style={styles.actionHighlight}>
      <Button label={target.label} icon={target.icon} variant="gold" onPress={onPress} />
    </View>;
  }
  return <Pressable accessibilityRole="button" accessibilityLabel={[target.label, target.detail, target.badge].filter(Boolean).join(', ')}
    accessibilityHint="Lanjut ke langkah berikutnya" onPress={onPress}
    style={({ pressed }) => [styles.contentHighlight, pressed && styles.highlightPressed]}>
    <View style={s.row}>
      <IconTile name={target.icon} tone="gold" />
      <View style={[s.flex, s.stack]}>
        <Text style={s.title}>{target.label}</Text>
        {target.detail && <Text style={s.body}>{target.detail}</Text>}
        {target.badge && <Tag tone={target.badge === 'Dapat dikonfirmasi' ? 'blue' : 'gold'}>{target.badge}</Tag>}
      </View>
      <Icon name="chevron-forward" color={colors.blue} size={18} />
    </View>
    {target.fields && <View style={styles.formFields}>{target.fields.map(({ label, value }) => (
      <View style={styles.formField} key={label}><Text style={styles.fieldLabel}>{label}</Text><Text style={s.label}>{value}</Text></View>
    ))}</View>}
  </Pressable>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  welcomeBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  welcomeSheet: { width: '100%', maxWidth: 490, maxHeight: '100%', alignSelf: 'center', flexGrow: 0, flexShrink: 1,
    backgroundColor: colors.paper, borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  welcomeContent: { padding: 20, gap: 12 },
  illustration: { borderRadius: 17, backgroundColor: colors.artwork, alignItems: 'center', justifyContent: 'center', minHeight: 122 },
  stage: { flex: 1, backgroundColor: colors.bg },
  stageTint: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  stageBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 16,
    backgroundColor: colors.paper, borderBottomWidth: 1, borderBottomColor: colors.line },
  mode: { color: colors.blue, fontSize: 12, fontWeight: '800' },
  scrollContent: { flexGrow: 1, width: '100%', maxWidth: 530, alignSelf: 'center', padding: 16, gap: 12 },
  mockHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 53,
    borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: colors.paper },
  context: { backgroundColor: colors.bg, padding: 12, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, gap: 9 },
  segments: { backgroundColor: colors.sky, borderRadius: 11, flexDirection: 'row', gap: 4, padding: 4 },
  segment: { flex: 1, padding: 8, borderRadius: 8, textAlign: 'center', fontWeight: '700', fontSize: 13, color: colors.mute },
  selectedSegment: { backgroundColor: colors.paper, color: colors.blue },
  actionHighlight: { padding: 4, backgroundColor: colors.paper, borderColor: colors.gold, borderRadius: 18, borderWidth: 2 },
  contentHighlight: { padding: 12, gap: 10, backgroundColor: colors.paper, borderColor: colors.gold, borderRadius: 18, borderWidth: 2 },
  highlightPressed: { opacity: 0.86 },
  formFields: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  formField: { flexBasis: '45%', flexGrow: 1, backgroundColor: colors.bg, borderRadius: 9, padding: 7 },
  fieldLabel: { color: colors.mute, fontSize: 12, lineHeight: 17 },
  tip: { marginTop: 2, gap: 10, padding: 16, borderRadius: 18, backgroundColor: colors.paper, boxShadow: colors.shadow },
  pointer: { position: 'absolute', top: -6, left: 27, width: 14, height: 14, transform: [{ rotate: '45deg' }], backgroundColor: colors.paper },
  progress: { height: 4, backgroundColor: colors.sky, borderRadius: 4 },
  progressFill: { height: 4, backgroundColor: colors.blue, borderRadius: 4 },
  previewNav: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', minHeight: 44, backgroundColor: colors.paper },
}));
