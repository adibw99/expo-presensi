import { Image } from 'expo-image';
import { type ComponentRef, useLayoutEffect, useRef, useState } from 'react';
import { type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CardPortraitImage } from '@/components/card-photo';
import { IconButton, useUi } from '@/components/ppnpn-ui';
import { djbcEmblem, kualaNamuLogo, kualaNamuOfficeQr } from '@/constants/branding';
import { type Employee, mediaUrl } from '@/lib/api';
import { type CardPhotoCrop, defaultCardPhotoCrop } from '@/lib/card-photo';
import {
  cardColors, cardDirectorate, cardEmployeeType, cardHeight, cardMinistry, cardOffice, cardOfficeSite, cardReturnMessage, cardWidth,
} from '@/lib/employee-card';
import { initials } from '@/lib/format';

const sides = ['Tampak depan', 'Tampak belakang'] as const;
type CardSide = 0 | 1;

export function EmployeeCardPreview({ employee, crop = defaultCardPhotoCrop, onPortraitRatio }: {
  employee: Employee; crop?: CardPhotoCrop; onPortraitRatio?: (ratio: number) => void;
}) {
  const { colors } = useUi();
  const [width, setWidth] = useState(0);
  const [side, setSide] = useState<CardSide>(0);
  const selectedSide = useRef<CardSide>(0);
  const carousel = useRef<ComponentRef<typeof ScrollView>>(null);

  useLayoutEffect(() => {
    if (width > 0) carousel.current?.scrollTo({ x: width * selectedSide.current, animated: false });
  }, [width]);

  function onScroll({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
    if (width === 0) return;
    const next = nativeEvent.contentOffset.x >= width / 2 ? 1 : 0;
    if (selectedSide.current === next) return;
    selectedSide.current = next;
    setSide(next);
  }

  return <View style={styles.preview}>
    <View style={styles.viewport} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      {width > 0 && <ScrollView ref={carousel} horizontal pagingEnabled directionalLockEnabled
        style={styles.carousel} showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={onScroll}>
        {sides.map((label, index) => (
          <View key={label} style={{ width }} aria-hidden={side !== index}
            accessibilityElementsHidden={side !== index} importantForAccessibility={side === index ? 'auto' : 'no-hide-descendants'}>
            {index === 0 ? <Front employee={employee} crop={crop} onPortraitRatio={onPortraitRatio} /> : <Back />}
          </View>
        ))}
      </ScrollView>}
    </View>
    <View style={styles.controls}>
      <IconButton icon="chevron-back" label="Lihat sisi depan" disabled={side === 0 || width === 0}
        onPress={() => carousel.current?.scrollTo({ x: 0, animated: true })} />
      <Text accessibilityLiveRegion="polite" style={[styles.side, { color: colors.ink }]}>{sides[side]}</Text>
      <IconButton icon="chevron-forward" label="Lihat sisi belakang" disabled={side === 1 || width === 0}
        onPress={() => carousel.current?.scrollTo({ x: width, animated: true })} />
    </View>
  </View>;
}

function Front({ employee, crop, onPortraitRatio }: {
  employee: Employee; crop: CardPhotoCrop; onPortraitRatio?: (ratio: number) => void;
}) {
  const photo = mediaUrl(employee.avatar_url);
  return <View style={[styles.card, styles.front]}>
    <View style={styles.header}>
      <Image source={djbcEmblem} style={styles.emblem} contentFit="contain" accessibilityLabel="Lambang Direktorat Jenderal Bea dan Cukai" />
      <View style={styles.wordmark}>
        <Text style={styles.directorate} maxFontSizeMultiplier={1.2}>{cardDirectorate}</Text>
        <Text style={styles.ministry} maxFontSizeMultiplier={1.2}>{cardMinistry}</Text>
      </View>
    </View>
    <View style={styles.portrait} onLayout={({ nativeEvent: { layout } }) => {
      if (layout.width > 0 && layout.height > 0) onPortraitRatio?.(layout.width / layout.height);
    }}>
      <Text style={styles.initials}>{initials(employee.name)}</Text>
      {photo && <CardPortraitImage uri={photo} crop={crop} />}
    </View>
    <View style={styles.identity}>
      <Text style={styles.name} numberOfLines={2} maxFontSizeMultiplier={1.2}>{employee.name}</Text>
      <Text style={styles.details} maxFontSizeMultiplier={1.2}>{cardEmployeeType}</Text>
      <Text style={styles.details} maxFontSizeMultiplier={1.2}>{cardOffice}</Text>
    </View>
  </View>;
}

function Back() {
  return <View style={[styles.card, styles.back]}>
    <View style={[styles.ring, styles.outerRing]} aria-hidden pointerEvents="none" />
    <View style={[styles.ring, styles.innerRing]} aria-hidden pointerEvents="none" />
    <View style={styles.header}>
      <View style={styles.backLogo}>
        <Image source={kualaNamuLogo} style={styles.backMark} contentFit="contain" aria-hidden />
      </View>
      <Text style={styles.backOffice} maxFontSizeMultiplier={1.2}>{cardOffice}</Text>
    </View>
    <View style={styles.returnInfo}>
      <Image source={kualaNamuOfficeQr} style={styles.qr} contentFit="contain" accessibilityLabel="Kode QR situs resmi kantor" />
      <View style={styles.wordmark}>
        <Text style={styles.returnText} maxFontSizeMultiplier={1.2}>{cardReturnMessage}</Text>
        <Text style={styles.site} maxFontSizeMultiplier={1.2}>{cardOfficeSite}</Text>
      </View>
    </View>
  </View>;
}

const cardRatio = cardWidth / cardHeight;

const styles = StyleSheet.create({
  preview: { width: '100%', maxWidth: 294, alignSelf: 'center', gap: 12 },
  viewport: { width: '100%', aspectRatio: cardRatio },
  carousel: { flex: 1 },
  card: { width: '100%', aspectRatio: cardRatio, borderRadius: 16, borderWidth: 1, overflow: 'hidden', padding: 16, gap: 12 },
  front: { backgroundColor: cardColors.paper, borderColor: cardColors.line },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emblem: { width: 52, height: 46 },
  wordmark: { flex: 1, minWidth: 0, gap: 3 },
  directorate: { color: cardColors.ink, fontSize: 12, lineHeight: 14, fontWeight: '800', textTransform: 'uppercase' },
  ministry: { color: cardColors.muted, fontSize: 10, lineHeight: 12, fontWeight: '600', textTransform: 'uppercase' },
  portrait: { flex: 1, minHeight: 0, borderRadius: 9, backgroundColor: cardColors.portrait,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { color: cardColors.blue, fontSize: 52, fontWeight: '800' },
  identity: { borderTopWidth: 3, borderTopColor: cardColors.gold, paddingTop: 9, gap: 3 },
  name: { color: cardColors.ink, fontSize: 23, lineHeight: 26, fontWeight: '800' },
  details: { color: cardColors.muted, fontSize: 12, lineHeight: 15 },
  back: { backgroundColor: cardColors.blue, borderColor: cardColors.blue, justifyContent: 'space-between' },
  ring: { position: 'absolute', aspectRatio: 1, borderRadius: 999, borderWidth: 1, borderColor: cardColors.blueLine, opacity: 0.45 },
  outerRing: { top: '17%', right: '-43%', width: '119%' },
  innerRing: { top: '23%', right: '-34%', width: '100%' },
  backLogo: { width: 55, height: 39, padding: 5, borderRadius: 7, backgroundColor: cardColors.paper },
  backMark: { width: '100%', height: '100%' },
  backOffice: { flex: 1, color: cardColors.paper, fontSize: 15, lineHeight: 18, fontWeight: '800' },
  returnInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 11, borderTopWidth: 1, borderTopColor: cardColors.blueLine },
  qr: { width: 67, height: 67, backgroundColor: cardColors.paper, borderRadius: 4 },
  returnText: { color: cardColors.paper, fontSize: 12, lineHeight: 16 },
  site: { color: cardColors.blueText, fontSize: 10, lineHeight: 13, fontWeight: '700' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  side: { flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '700' },
});
