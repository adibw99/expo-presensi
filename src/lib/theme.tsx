import { createContext, type PropsWithChildren, useContext } from 'react';
import { useColorScheme } from 'react-native';

export const lightColors = {
  heading: '#0C2541',
  blue: '#135BA9',
  primary: '#135BA9',
  deepBlue: '#0C2541',
  mediumBlue: '#2D5F93',
  paper: '#FFFFFF',
  bg: '#F3F6FA',
  ink: '#122942',
  mute: '#53677C',
  placeholder: '#687A90',
  line: '#DFE7EF',
  controlBorder: '#DFE7EF',
  sky: '#EAF3FE',
  gold: '#F8C94A',
  goldOnBlue: '#FFDA70',
  onGold: '#0C2541',
  onBlue: '#FFFFFF',
  onBlueMuted: '#E4EDF7',
  blueOverlay: 'rgba(255,255,255,0.11)',
  green: '#17694E',
  mint: '#E5F4EC',
  amber: '#83520A',
  cream: '#FFF2D9',
  red: '#A13937',
  rose: '#FCECEB',
  scrim: 'rgba(12,37,65,0.46)',
  shadow: '0 1px 4px rgba(11,35,60,0.09)',
  artwork: '#EAF3FE',
  artworkMint: '#E5F4EC',
  artworkCream: '#FFF2D9',
  navArtwork: 'transparent',
};

export type ThemeColors = typeof lightColors;

export const darkColors: ThemeColors = {
  ...lightColors,
  heading: '#F0F5FC',
  blue: '#9BC9FF',
  primary: '#2866A4',
  deepBlue: '#182F4B',
  mediumBlue: '#22456D',
  paper: '#172435',
  bg: '#0F1927',
  ink: '#E7EFF8',
  mute: '#B2C2D4',
  placeholder: '#A2B3C8',
  line: '#394C63',
  controlBorder: '#637D98',
  sky: '#233B56',
  green: '#9AE0C2',
  mint: '#1B3C34',
  amber: '#F8D37D',
  cream: '#47391E',
  red: '#FFB4B0',
  rose: '#472B35',
  scrim: 'rgba(2,8,15,0.72)',
  shadow: '0 1px 4px rgba(0,0,0,0.25)',
  artwork: '#B4C9DF',
  artworkMint: '#AFD0C6',
  artworkCream: '#D8C59D',
  navArtwork: '#A9C0D8',
};

const DarkModeContext = createContext(false);

export function AppThemeProvider({ children }: PropsWithChildren) {
  return <DarkModeContext.Provider value={useColorScheme() === 'dark'}>{children}</DarkModeContext.Provider>;
}

export function useDarkMode() {
  return useContext(DarkModeContext);
}

export function createThemeHook<T>(create: (colors: ThemeColors) => T) {
  const light = create(lightColors);
  const dark = create(darkColors);
  return function useThemeValue() {
    return useDarkMode() ? dark : light;
  };
}
