import type { ImageSourcePropType } from 'react-native';

/**
 * Today tokens: stickers on dotted paper. Every card is a die-cut sticker
 * (thick light edge, big radius, soft drop shadow, a small tilt) in one of
 * three sticker packs. "auto" follows the phone: classic by day, neon by night.
 */

/**
 * Subject colour keys, classic-pack values. Order matters: subjects take them
 * in this order (useSubjectColor), so the loudest colours come first.
 */
export const pastel = {
  sage: '#D7FF3A', // lime
  rose: '#FF4FA3', // pink
  sky: '#3D5BFF', // blue
  peach: '#FF7A1A', // orange
  lilac: '#B79CFF',
  mint: '#4FE3A0',
  butter: '#FFE14D',
  aqua: '#3DDCD6',
  sand: '#F2C98A',
  powder: '#A9B8FF',
} as const;
export type ColorKey = keyof typeof pastel;
/** Ink on coloured stickers (same in every pack). */
export const tileInk = '#111111';

export type Pack = 'classic' | 'pastel' | 'neon';
export type PackPref = Pack | 'auto';

export interface AppTheme {
  mode: 'light' | 'dark';
  pack: Pack;
  bg: string; // the dotted page
  dots: ImageSourcePropType; // repeating dot tile for the page
  paper: string; // neutral sticker fill
  edge: string; // die-cut sticker edge
  shadow: string; // drop shadow colour
  text: string;
  textMuted: string;
  textFaint: string;
  tint: string; // primary action fill
  tintOn: string; // text on tint
  outline: string; // hairlines, inputs
  danger: string; // stamps, "below the line"
  grey: string; // past / done stickers
  colors: Record<ColorKey, string>;
  /** Text colour on each coloured sticker. */
  on: Record<ColorKey, string>;
  // legacy names still read by login/common components
  bgElevated: string;
  cardSolid: string;
}

const inkOn = (white: ColorKey[]) =>
  Object.fromEntries((Object.keys(pastel) as ColorKey[]).map((k) => [k, white.includes(k) ? '#FFFFFF' : tileInk])) as Record<ColorKey, string>;

const classic: AppTheme = {
  mode: 'light',
  pack: 'classic',
  bg: '#F3F2EC',
  dots: require('../../assets/images/dots-classic.png'),
  paper: '#FFFFFF',
  edge: '#FFFFFF',
  shadow: 'rgba(0,0,0,0.35)',
  text: '#111111',
  textMuted: 'rgba(17,17,17,0.68)',
  textFaint: 'rgba(17,17,17,0.5)',
  tint: '#111111',
  tintOn: '#FFFFFF',
  outline: '#111111',
  danger: '#E3170A',
  grey: '#E4E1D6',
  colors: { ...pastel },
  on: inkOn(['rose', 'sky']),
  bgElevated: '#FFFFFF',
  cardSolid: '#FFFFFF',
};

const pastelPack: AppTheme = {
  ...classic,
  pack: 'pastel',
  bg: '#FBF8F2',
  dots: require('../../assets/images/dots-pastel.png'),
  grey: '#ECE8DE',
  colors: { sage: '#E9F7A6', rose: '#FFB8D6', sky: '#AFC0FF', peach: '#FFC9A1', lilac: '#DCCBFF', mint: '#AEEFD2', butter: '#FFF0A0', aqua: '#B5EEEA', sand: '#F7E2C2', powder: '#D3DBFF' },
  on: inkOn([]),
};

const neon: AppTheme = {
  mode: 'dark',
  pack: 'neon',
  bg: '#121211',
  dots: require('../../assets/images/dots-neon.png'),
  paper: '#1E1E1C',
  edge: '#F3F2EC',
  shadow: 'rgba(0,0,0,0.7)',
  text: '#F3F2EC',
  textMuted: 'rgba(243,242,236,0.7)',
  textFaint: 'rgba(243,242,236,0.5)',
  tint: '#CCFF00',
  tintOn: tileInk,
  outline: '#F3F2EC',
  danger: '#FF3B2F',
  grey: '#3A3A37',
  colors: { sage: '#CCFF00', rose: '#FF2E93', sky: '#3D6BFF', peach: '#FF6A00', lilac: '#A57CFF', mint: '#00E5A0', butter: '#FFE000', aqua: '#00D8E0', sand: '#FFB860', powder: '#8EA2FF' },
  on: inkOn(['rose', 'sky']),
  bgElevated: '#1E1E1C',
  cardSolid: '#1E1E1C',
};

export const packs: Record<Pack, AppTheme> = { classic, pastel: pastelPack, neon };
/** Kept for callers that still pick by OS scheme. */
export const lightTheme = classic;
export const darkTheme = neon;

export const radius = { sm: 10, md: 16, lg: 24, xl: 28, pill: 999 };

/** Sticker edge width; shadowOffset is the drop-shadow lift. */
export const stroke = 5;
export const shadowOffset = { tile: 10, control: 6 };

/** Families loaded in the root layout. Bricolage for everything, Caveat for scribbles. */
export const font = {
  400: 'Bricolage-400',
  500: 'Bricolage-400',
  600: 'Bricolage-600',
  700: 'Bricolage-700',
  800: 'Bricolage-800',
  900: 'Bricolage-800',
  hand: 'Caveat-600',
  handBold: 'Caveat-700',
} as const;
