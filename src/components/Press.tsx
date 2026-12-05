import { Pressable, type PressableProps, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const AP = Animated.createAnimatedComponent(Pressable);

type Props = PressableProps & {
  style?: ViewStyle | ViewStyle[];
  scaleTo?: number;
};

/** A pressable that dips slightly on touch (no spring, no bounce). */
export function Press({ style, scaleTo = 0.97, onPressIn, ...rest }: Props) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AP
      onPressIn={(e) => {
        s.value = withTiming(scaleTo, { duration: 90 });
        onPressIn?.(e);
      }}
      onPressOut={() => {
        s.value = withTiming(1, { duration: 140 });
      }}
      style={[anim, style as any]}
      {...rest}
    />
  );
}
