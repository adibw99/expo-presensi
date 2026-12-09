import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { router, usePathname, type Href } from "expo-router";
import { useState, type ComponentProps, type PropsWithChildren, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GalleryIcon } from "@/components/gallery-artwork";
import { kualaNamuLogo } from "@/constants/branding";
import { mediaUrl } from "@/lib/api";
import { initials, timeLabel } from "@/lib/format";
import { createThemeHook, type ThemeColors } from "@/lib/theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];
export type Tone = "blue" | "green" | "gold" | "red" | "gray";

export function Icon({
  name,
  size = 22,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const { colors } = useUi();
  return (
    <Ionicons
      name={name}
      size={size}
      color={color ?? colors.ink}
      accessible={false}
      importantForAccessibility="no"
      aria-hidden
    />
  );
}

export function IconTile({
  name,
  tone = "blue",
}: {
  name: IconName;
  tone?: Tone;
}) {
  const { s, tones } = useUi();
  return (
    <View style={[s.iconTile, { backgroundColor: tones[tone][1] }]}>
      <Icon name={name} color={tones[tone][0]} />
    </View>
  );
}

export function Brand() {
  const { s } = useUi();
  return (
    <View style={s.row}>
      <Image
        source={kualaNamuLogo}
        style={s.brandMark}
        contentFit="contain"
        accessible={false}
        aria-hidden
        loading="eager"
      />
      <View style={s.flex}>
        <Text style={s.brandTitle}>PPNPN BeKNO</Text>
        <Text style={s.brandSub}>KPPBC TMP B Kuala Namu</Text>
      </View>
    </View>
  );
}

export function Avatar({
  name,
  url,
  size = 43,
}: {
  name: string;
  url?: string | null;
  size?: number;
}) {
  const { s } = useUi();
  const uri = mediaUrl(url);
  return (
    <View
      style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={[s.avatarText, { fontSize: size * 0.34 }]}>
        {initials(name)}
      </Text>
      {uri && (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory"
        />
      )}
    </View>
  );
}

export function Button({
  label,
  icon,
  onPress,
  busy,
  disabled,
  variant = "primary",
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  variant?: "primary" | "outline" | "danger" | "gold";
}) {
  const { colors, s } = useUi();
  const fg = {
    primary: colors.onBlue,
    outline: colors.blue,
    danger: colors.red,
    gold: colors.onGold,
  }[variant];
  const bg = {
    primary: colors.primary,
    outline: colors.paper,
    danger: colors.rose,
    gold: colors.gold,
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: bg,
          borderColor: variant === "outline" ? colors.controlBorder : bg,
          opacity: disabled ? 0.5 : pressed ? 0.79 : 1,
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        icon && <Icon name={icon} color={fg} size={19} />
      )}
      <Text style={[s.buttonLabel, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors, s } = useUi();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.iconButton,
        { opacity: disabled ? 0.38 : pressed ? 0.63 : 1 },
      ]}
    >
      <Icon name={icon} size={21} color={colors.blue} />
    </Pressable>
  );
}

export function Card({ children }: PropsWithChildren) {
  const { s } = useUi();
  return <View style={s.card}>{children}</View>;
}

export function Tag({
  children,
  tone = "blue",
}: PropsWithChildren<{ tone?: Tone }>) {
  const { s, tones } = useUi();
  return (
    <View style={[s.tag, { backgroundColor: tones[tone][1] }]}>
      <Text style={[s.tagText, { color: tones[tone][0] }]}>{children}</Text>
    </View>
  );
}

export function Notice({
  children,
  tone = "blue",
}: PropsWithChildren<{ tone?: Tone }>) {
  const { s, tones } = useUi();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[s.notice, { backgroundColor: tones[tone][1] }]}
    >
      <Icon
        name={
          tone === "red"
            ? "alert-circle-outline"
            : tone === "green"
              ? "checkmark-circle-outline"
              : "information-circle-outline"
        }
        size={20}
        color={tones[tone][0]}
      />
      <Text style={[s.noticeText, { color: tones[tone][0] }]}>{children}</Text>
    </View>
  );
}

export function Empty({
  title,
  description,
  icon = "file-tray-outline",
}: {
  title: string;
  description?: string;
  icon?: IconName;
}) {
  const { s } = useUi();
  return (
    <View style={s.empty}>
      <IconTile name={icon} />
      <Text style={s.title}>{title}</Text>
      {description && (
        <Text style={[s.body, { textAlign: "center" }]}>{description}</Text>
      )}
    </View>
  );
}

export function Busy() {
  const { colors, s } = useUi();
  return (
    <View style={s.busy}>
      <ActivityIndicator
        color={colors.blue}
        size="large"
        accessibilityLabel="Memuat data"
      />
    </View>
  );
}

export function QueryStatus({
  pending,
  error,
  hasData,
  retry,
}: {
  pending: boolean;
  error?: string;
  hasData: boolean;
  retry: () => void;
}) {
  if (error)
    return (
      <>
        <Notice tone="red">{error}</Notice>
        <Button
          label="Coba lagi"
          variant="outline"
          icon="refresh-outline"
          onPress={retry}
        />
      </>
    );
  if (pending && !hasData) return <Busy />;
  return null;
}

export function Field({
  label,
  icon,
  end,
  ...input
}: TextInputProps & { label: string; icon?: IconName; end?: ReactNode }) {
  const { colors, s } = useUi();
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <View
        style={[s.inputBox, input.multiline && { alignItems: "flex-start" }]}
      >
        {icon && <Icon name={icon} color={colors.mute} size={19} />}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.placeholder}
          {...input}
          style={[s.input, input.multiline && s.multiline, input.style]}
        />
        {end}
      </View>
    </View>
  );
}

export function Section({ title, side }: { title: string; side?: ReactNode }) {
  const { s } = useUi();
  return (
    <View style={s.spread}>
      <Text style={[s.section, { flexShrink: 1 }]}>{title}</Text>
      {side}
    </View>
  );
}

const tabs = [
  { href: "/beranda", title: "Beranda", icon: "home" },
  { href: "/riwayat", title: "Riwayat", icon: "clock" },
  { href: "/presensi", title: "Presensi", icon: "camera" },
  { href: "/pengajuan", title: "Pengajuan", icon: "folder" },
  { href: "/akun", title: "Akun", icon: "profile" },
] as const;

const bottomNavMinHeight = 82;

function BottomNav({ onHeightChange }: { onHeightChange: (height: number) => void }) {
  const { colors, s } = useUi();
  const path = usePathname();
  return (
    <SafeAreaView
      edges={["bottom"]}
      pointerEvents="box-none"
      style={s.navOuter}
      onLayout={({ nativeEvent }) => onHeightChange(nativeEvent.layout.height)}
    >
      <View aria-hidden pointerEvents="none" style={s.navSurface} />
      <View accessibilityRole="tablist" pointerEvents="box-none" style={s.nav}>
        {tabs.map((tab) => {
          const selected = path === tab.href;
          const navigate = () => {
            if (!selected) router.navigate(tab.href);
          };
          if (tab.href === "/presensi") {
            return (
              <View key={tab.href} pointerEvents="box-none" style={[s.navSlot, s.centerTab]}>
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel={tab.title}
                  aria-selected={selected}
                  onPress={navigate}
                  style={({ pressed }) => [
                    s.centerIcon,
                    selected && s.centerIconSelected,
                    pressed && s.tabPressed,
                  ]}
                >
                  <GalleryIcon name={tab.icon} size={33} />
                </Pressable>
              </View>
            );
          }
          return (
            <Pressable
              key={tab.href}
              accessibilityRole="tab"
              accessibilityLabel={tab.title}
              aria-selected={selected}
              onPress={navigate}
              style={({ pressed }) => [s.navSlot, s.tab, pressed && s.tabPressed]}
            >
              <View
                style={[
                  s.tabIcon,
                  selected && { backgroundColor: colors.artwork },
                ]}
              >
                <GalleryIcon name={tab.icon} size={23} />
              </View>
              <Text style={[s.tabText, selected && { color: colors.blue }]}>
                {tab.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export function Screen({
  title,
  action,
  children,
  tabs: showTabs,
  refresh,
  refreshing,
  backTo = "/beranda",
}: PropsWithChildren<{
  title?: string;
  action?: ReactNode;
  tabs?: boolean;
  refresh?: () => void;
  refreshing?: boolean;
  backTo?: Href;
}>) {
  const { colors, s } = useUi();
  const [navHeight, setNavHeight] = useState(bottomNavMinHeight);
  return (
    <SafeAreaView edges={showTabs ? ["top", "left", "right"] : undefined} style={s.screen}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={s.header}>
          <View style={s.headerContent}>
            {title ? (
              <>
                <IconButton
                  icon="arrow-back"
                  label="Kembali"
                  onPress={() =>
                    router.canGoBack() ? router.back() : router.replace(backTo)
                  }
                />
                <Text
                  style={[s.headerTitle, s.flex]}
                  accessibilityRole="header"
                >
                  {title}
                </Text>
              </>
            ) : (
              <View style={s.flex}>
                <Brand />
              </View>
            )}
            {action}
          </View>
        </View>
        <View style={s.flex}>
          <ScrollView
            style={s.flex}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[s.scroll, showTabs && { paddingBottom: navHeight }]}
            refreshControl={
              refresh ? (
                <RefreshControl
                  refreshing={Boolean(refreshing)}
                  onRefresh={refresh}
                  tintColor={colors.blue}
                  colors={[colors.blue]}
                  progressBackgroundColor={colors.paper}
                />
              ) : undefined
            }
          >
            <View style={s.content}>{children}</View>
          </ScrollView>
          {showTabs && <BottomNav onHeightChange={setNavHeight} />}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function PunchTimes({
  start,
  end,
  inverse = false,
}: {
  start?: string | null;
  end?: string | null;
  inverse?: boolean;
}) {
  const { colors, s } = useUi();
  return (
    <View style={s.punchTimes}>
      {(
        [
          { icon: "log-in-outline", label: "Masuk", time: start },
          { icon: "log-out-outline", label: "Pulang", time: end },
        ] as const
      ).map((item) => (
        <View
          key={item.label}
          style={[s.punch, inverse && { backgroundColor: colors.blueOverlay }]}
        >
          <View style={s.row}>
            <Icon
              name={item.icon}
              size={17}
              color={inverse ? colors.onBlueMuted : colors.blue}
            />
            <Text style={[s.body, inverse && { color: colors.onBlue }]}>
              {item.label}
            </Text>
          </View>
          <Text style={[s.punchText, inverse && { color: colors.onBlue }]}>
            {timeLabel(item.time)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const createSharedStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1, minWidth: 0 },
    screen: { flex: 1, backgroundColor: colors.bg },
    header: {
      backgroundColor: colors.paper,
      borderBottomWidth: 1,
      borderBottomColor: colors.line,
    },
    headerContent: {
      minHeight: 68,
      width: "100%",
      maxWidth: 920,
      alignSelf: "center",
      paddingHorizontal: 18,
      paddingVertical: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    headerTitle: { color: colors.heading, fontSize: 19, fontWeight: "800" },
    scroll: { flexGrow: 1 },
    content: {
      width: "100%",
      maxWidth: 920,
      alignSelf: "center",
      paddingHorizontal: 18,
      paddingTop: 21,
      paddingBottom: 28,
      gap: 16,
    },
    brandMark: { width: 64, height: 43 },
    brandTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: "800",
      letterSpacing: -0.3,
    },
    brandSub: {
      color: colors.mute,
      fontSize: 12,
      fontWeight: "500",
      marginTop: 2,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    spread: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    stack: { gap: 8 },
    split: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
    wrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 8,
    },
    headline: {
      color: colors.heading,
      fontSize: 29,
      fontWeight: "800",
      letterSpacing: -0.9,
    },
    section: {
      color: colors.heading,
      fontSize: 20,
      fontWeight: "800",
      letterSpacing: -0.4,
    },
    title: { color: colors.ink, fontSize: 15, fontWeight: "800" },
    body: { color: colors.mute, fontSize: 14, lineHeight: 21 },
    label: {
      color: colors.ink,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: "700",
    },
    card: {
      backgroundColor: colors.paper,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 19,
      padding: 16,
      gap: 13,
    },
    avatar: {
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      backgroundColor: colors.sky,
    },
    avatarText: { color: colors.blue, fontWeight: "800" },
    iconTile: {
      width: 44,
      height: 44,
      borderRadius: 13,
      justifyContent: "center",
      alignItems: "center",
    },
    iconButton: {
      width: 43,
      height: 43,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 13,
      backgroundColor: colors.sky,
    },
    button: {
      minHeight: 50,
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    buttonLabel: {
      fontSize: 14,
      fontWeight: "800",
      textAlign: "center",
      flexShrink: 1,
    },
    tag: {
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 20,
      maxWidth: "100%",
    },
    tagText: { fontSize: 12, lineHeight: 16, fontWeight: "800" },
    notice: {
      flexDirection: "row",
      alignItems: "flex-start",
      padding: 12,
      borderRadius: 12,
      gap: 8,
    },
    noticeText: { flex: 1, fontSize: 13, lineHeight: 20, fontWeight: "600" },
    empty: {
      alignItems: "center",
      gap: 9,
      paddingVertical: 23,
      paddingHorizontal: 14,
    },
    busy: { minHeight: 116, justifyContent: "center", alignItems: "center" },
    field: { gap: 7 },
    inputBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingHorizontal: 13,
      paddingVertical: 2,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.controlBorder,
      backgroundColor: colors.paper,
      minHeight: 49,
    },
    input: {
      flex: 1,
      minWidth: 0,
      color: colors.ink,
      fontSize: 15,
      paddingVertical: 10,
    },
    multiline: { minHeight: 96, textAlignVertical: "top" },
    navOuter: {
      position: "absolute",
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 1,
    },
    navSurface: {
      position: "absolute",
      top: 25,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.paper,
      borderTopWidth: 1,
      borderTopColor: colors.line,
    },
    nav: {
      flexDirection: "row",
      maxWidth: 680,
      width: "100%",
      alignSelf: "center",
      alignItems: "flex-end",
      minHeight: bottomNavMinHeight,
      paddingTop: 3,
      paddingBottom: 6,
      paddingHorizontal: 3,
    },
    navSlot: {
      flexBasis: 0,
      flexGrow: 1,
      minWidth: 0,
    },
    tab: {
      alignItems: "center",
      gap: 3,
      minHeight: 50,
      justifyContent: "center",
    },
    tabIcon: {
      width: 37,
      height: 30,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.navArtwork,
      transform: [{ translateY: 2 }],
    },
    tabPressed: { opacity: 0.65 },
    centerTab: {
      alignItems: "center",
      alignSelf: "flex-start",
    },
    centerIcon: {
      width: "100%",
      maxWidth: 62,
      maxHeight: 62,
      aspectRatio: 1,
      borderRadius: 31,
      borderWidth: 4,
      borderColor: colors.bg,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      boxShadow: colors.shadow,
    },
    centerIconSelected: { backgroundColor: colors.mediumBlue, borderColor: colors.sky },
    tabText: {
      color: colors.mute,
      fontWeight: "700",
      fontSize: 11,
      textAlign: "center",
    },
    punchTimes: { flexDirection: "row", gap: 10 },
    punch: {
      flex: 1,
      minWidth: 0,
      gap: 4,
      padding: 11,
      borderRadius: 13,
      backgroundColor: colors.bg,
    },
    punchText: {
      color: colors.heading,
      fontSize: 27,
      lineHeight: 32,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
      letterSpacing: 0.1,
    },
  });

export const useUi = createThemeHook((colors) => ({
  colors,
  s: createSharedStyles(colors),
  tones: {
    blue: [colors.blue, colors.sky],
    green: [colors.green, colors.mint],
    gold: [colors.amber, colors.cream],
    red: [colors.red, colors.rose],
    gray: [colors.mute, colors.bg],
  },
}));
