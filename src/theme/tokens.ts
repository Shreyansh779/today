import type { ImageSourcePropType } from 'react-native';

/**
 * Today tokens: stickers on dotted paper. Every card is a die-cut sticker
 * (thick light edge, big radius, soft drop shadow, a small tilt).
 */

/**
 * Subject colour keys, classic values. Order matters: subjects take them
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
/** Ink on coloured stickers. */
export const tileInk = '#111111';

export interface AppTheme {
  mode: 'light' | 'dark';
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

export const classic: AppTheme = {
  mode: 'light',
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
