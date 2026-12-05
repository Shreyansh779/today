import { View, type TextProps, type ViewStyle } from 'react-native';
import { budget } from '../api/services';
import { radius, shadowOffset, tileInk, useTheme, type ColorKey } from '../theme';
import { Txt as Text } from './Txt';
import { Slab } from './Slab';

export type TileColor = ColorKey | 'paper';

export type Status = 'ok' | 'edge' | 'below';
/** below: under 75% · edge: can't miss the next one · ok: has room. */
export function statusOf(present: number, total: number): Status {
  const b = budget(present, total);
  return !b.safe ? 'below' : b.n === 0 ? 'edge' : 'ok';
}

/** Attendance status, independent of the subject's colour: red label = below 75%, white label = can't miss. */
export function StatusBadge({ status, style }: { status: Status; style?: ViewStyle }) {
  const t = useTheme();
  if (status === 'ok') return null;
  const below = status === 'below';
  return (
    <View style={[{ alignSelf: 'flex-start', borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: below ? t.danger : '#FFFFFF', borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 2, transform: [{ rotate: '-2deg' }] }, style]}>
      <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3, color: below ? '#FFFFFF' : tileInk }}>{below ? 'below 75%' : "can't miss"}</Text>
    </View>
  );
}

/** The one card of the app: a sticker in a subject colour (or plain paper); squishes when pressed. */
export function Tile({
  color = 'paper',
  onPress,
  onLongPress,
  style,
  children,
  label,
}: {
  color?: TileColor;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: ViewStyle;
  children: React.ReactNode;
  label?: string;
}) {
  const t = useTheme();
  const pressable = onPress || onLongPress;
  return (
    <Slab
      style={style}
      face={{ backgroundColor: color === 'paper' ? t.paper : t.colors[color], padding: 16 }}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole={pressable ? 'button' : undefined}
      accessibilityLabel={label}>
      {children}
    </Slab>
  );
}

/** Text in the right ink for the sticker it sits on. */
export function TileText({ on = 'paper', muted, style, ...rest }: TextProps & { on?: TileColor; muted?: boolean }) {
  const t = useTheme();
  const base = on === 'paper' ? t.text : t.on[on];
  return <Text {...rest} style={[{ color: base, opacity: muted ? 0.68 : 1 }, style]} />;
}

/** Small pill sticker button (Join, View ↗). `small` for tight tiles. */
export function PillButton({ label, onPress, filled, a11y, small }: { label: string; onPress: () => void; filled?: boolean; a11y?: string; small?: boolean }) {
  return (
    <Slab
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      hitSlop={10}
      offset={shadowOffset.control}
      radius={radius.pill}
      borderColor="#FFFFFF"
      face={{ flexGrow: 0, paddingHorizontal: small ? 12 : 15, paddingVertical: small ? 5 : 8, backgroundColor: filled ? tileInk : '#FFFFFF' }}>
      <Text style={{ fontSize: small ? 13 : 14, fontWeight: '800', color: filled ? '#FFFFFF' : tileInk }}>{label}</Text>
    </Slab>
  );
}
