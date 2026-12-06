import { Pressable, View, type PressableProps, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { radius as R, shadowOffset, stroke, useTheme } from '../theme';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  /** Outer layout (flex, margins, width). */
  style?: ViewStyle;
  /** The face: fill, padding, alignment. Edge, radius and lift are added here. */
  face?: ViewStyle;
  /** How far the sticker lifts off the page (shadow size). */
  offset?: number;
  radius?: number;
  borderColor?: string;
  shadowColor?: string;
  children?: React.ReactNode;
};

/**
 * A sticker: die-cut light edge, big radius, soft drop shadow. Pressable when
 * given onPress/onLongPress; it then squishes a little and springs back.
 */
export function Slab({ style, face, offset = shadowOffset.tile, radius = R.lg, borderColor, shadowColor, children, onPress, onLongPress, onPressIn, onPressOut, ...rest }: Props) {
  const t = useTheme();
  const p = useSharedValue(1);
  const squish = useAnimatedStyle(() => ({ transform: [{ scale: p.value }] }));
  const pressable = !!(onPress || onLongPress);
  const faceStyle: ViewStyle = {
    flexGrow: 1,
    borderWidth: offset < shadowOffset.tile ? 3 : stroke,
    borderColor: borderColor ?? t.edge,
    borderRadius: radius,
    boxShadow: `0px ${offset}px ${offset * 2.2}px -${Math.round(offset * 0.8)}px ${shadowColor ?? t.shadow}`,
    ...face,
  };

  if (!pressable) {
    return (
      <View style={style}>
        <View style={faceStyle}>{children}</View>
      </View>
    );
  }
  return (
    <Pressable
      {...rest}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={(e) => {
        p.value = withTiming(0.96, { duration: 80 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        p.value = withSpring(1, { damping: 10, stiffness: 320 });
        onPressOut?.(e);
      }}
      style={style}>
      <Animated.View style={[faceStyle, squish]}>{children}</Animated.View>
    </Pressable>
  );
}
