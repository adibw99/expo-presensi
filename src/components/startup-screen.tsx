import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";

import { kualaNamuLogo } from "@/constants/branding";
import { lightColors } from "@/lib/theme";

export function StartupScreen({ onLayout }: { onLayout: () => void }) {
  return (
    <View
      style={styles.screen}
      accessibilityState={{ busy: true }}
      onLayout={onLayout}
    >
      <StatusBar style="light" />
      <View style={styles.mark}>
        <Image
          source={kualaNamuLogo}
          style={styles.logo}
          contentFit="contain"
          loading="eager"
          accessibilityLabel="Logo Bea Cukai Kuala Namu"
        />
        <Text style={styles.title}>Bea Cukai Kualanamu</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: lightColors.deepBlue,
  },
  mark: {
    width: "100%",
    alignItems: "center",
  },
  logo: {
    width: 184,
    maxWidth: "85%",
    aspectRatio: 1024 / 479,
  },
  title: {
    position: "absolute",
    top: "100%",
    left: 16,
    right: 16,
    marginTop: 16,
    color: lightColors.onBlue,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
});
