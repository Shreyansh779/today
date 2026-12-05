import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { font } from '../theme/tokens';

/**
 * Text in the app's typefaces. fontWeight picks the Bricolage file (custom fonts
 * ignore fontWeight on Android); `hand` switches to Caveat for scribbled notes.
 */
export function Txt({ style, hand, ...rest }: TextProps & { hand?: boolean }) {
  const { fontWeight, fontFamily, ...s } = StyleSheet.flatten(style) ?? ({} as TextStyle);
  const w = (fontWeight === 'bold' ? '700' : fontWeight === 'normal' || !fontWeight ? '400' : String(fontWeight)) as keyof typeof font;
  const family = fontFamily ?? (hand ? (Number(w) >= 700 ? font.handBold : font.hand) : (font[w] ?? font[400]));
  return <Text {...rest} style={[{ fontFamily: family }, s]} />;
}
