import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, type ViewStyle } from 'react-native';
import { radius, shadowOffset, useTheme } from '../theme';
import { Slab } from './Slab';
import { Txt as Text } from './Txt';

/** Full-width primary action: a fat ink pill sticker. */
export function Button({
  label,
  onPress,
  icon,
  loading,
  style,
}: {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const t = useTheme();
  return (
    <Slab
      onPress={loading ? () => {} : onPress ?? (() => {})}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: !!loading }}
      style={style}
      offset={shadowOffset.control + 1}
      radius={radius.pill}
      face={{ height: 56, backgroundColor: t.tint, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
      {loading ? (
        <ActivityIndicator color={t.tintOn} />
      ) : (
        <>
          <Text style={{ color: t.tintOn, fontSize: 18, fontWeight: '800' }}>{label}</Text>
          {icon && <Ionicons name={icon} size={18} color={t.tintOn} />}
        </>
      )}
    </Slab>
  );
}
