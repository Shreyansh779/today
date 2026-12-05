import { useEffect, useState } from 'react';
import { ImageBackground, Pressable, View, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeInDown,
  Keyframe,
  ReduceMotion,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { setPrefs, usePrefs } from '../store/prefs';
import { haptic } from '../theme/haptics';
import { radius, stroke, tileInk, useTheme, type AppTheme, type ColorKey } from '../theme';
import { Txt } from './Txt';

export type Fill = ColorKey | 'paper' | 'grey';
const RM = ReduceMotion.System;
const { lift: liftBuzz, drop: dropBuzz } = haptic; // plain refs for runOnJS inside worklets
const pop = Easing.bezier(0.2, 1.6, 0.4, 1); // the overshoot that makes a sticker "slap" down

export const fillOf = (t: AppTheme, c: Fill) => (c === 'paper' ? t.paper : c === 'grey' ? t.grey : t.colors[c]);
export const inkOf = (t: AppTheme, c: Fill) => (c === 'paper' || c === 'grey' ? t.text : t.on[c]);

/** Stable small tilt per sticker, so the page looks hand-placed but doesn't reshuffle on render. */
export function tiltOf(id: string, max = 3) {
  const h = [...id].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);
  return ((h % 1000) / 1000) * 2 * max - max;
}

/** Springy "stick in" entrance, staggered by index. (Built-in preset: custom Keyframes break layout on web.) */
export const stickIn = (i = 0) => ZoomIn.duration(480).easing(pop).delay(Math.min(i, 8) * 60).reduceMotion(RM);

/** The sticker look on any view: die-cut edge, big radius, soft lift. */
export const stickerFace = (t: AppTheme, fill: string, lift = 10): ViewStyle => ({
  backgroundColor: fill,
  borderWidth: stroke,
  borderColor: t.edge,
  borderRadius: radius.lg,
  boxShadow: `0px ${lift}px ${lift * 2.2}px -${Math.round(lift * 0.8)}px ${t.shadow}`,
});

/** Dotted paper behind every screen. */
export function Paper({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <ImageBackground source={t.dots} resizeMode="repeat" style={[{ flex: 1, backgroundColor: t.bg }, style]}>
      {children}
    </ImageBackground>
  );
}

/**
 * A sticker. Press and hold, then drag, to move it (it remembers where you put
 * it). Hold without moving, or tap ↻, to flip it when it has a back.
 */
export function Sticker({
  id,
  color = 'paper',
  tilt,
  index = 0,
  onPress,
  back,
  stamp,
  style,
  face,
  label,
  fixed,
  children,
}: {
  id: string;
  /** No drag (stickers holding text fields, where a long press is for the field). */
  fixed?: boolean;
  color?: Fill;
  tilt?: number;
  index?: number;
  onPress?: () => void;
  back?: React.ReactNode;
  stamp?: string | null;
  style?: ViewStyle;
  face?: ViewStyle;
  label?: string;
  children: React.ReactNode;
}) {
  const t = useTheme();
  const saved = usePrefs().pos[id];
  const x = useSharedValue(saved?.x ?? 0);
  const y = useSharedValue(saved?.y ?? 0);
  const lift = useSharedValue(0);
  const flip = useSharedValue(0);
  const [flipped, setFlipped] = useState(false);
  const r = tilt ?? tiltOf(id);

  // "tidy up" in settings clears saved positions; follow it.
  useEffect(() => {
    x.value = withSpring(saved?.x ?? 0);
    y.value = withSpring(saved?.y ?? 0);
  }, [saved?.x, saved?.y, x, y]);

  const toggle = () => {
    if (!back) return;
    haptic.tap();
    flip.value = withTiming(flipped ? 0 : 180, { duration: 420, easing: Easing.out(Easing.back(1.4)), reduceMotion: RM });
    setFlipped(!flipped);
  };
  const save = (nx: number, ny: number) => setPrefs((p) => ({ pos: { ...p.pos, [id]: { x: nx, y: ny } } }));

  const sx = useSharedValue(0);
  const sy = useSharedValue(0);
  const drag = Gesture.Pan()
    .enabled(!fixed)
    .activateAfterLongPress(350)
    .onStart(() => {
      sx.value = x.value;
      sy.value = y.value;
      lift.value = withTiming(1, { duration: 120 });
      runOnJS(liftBuzz)();
    })
    .onUpdate((e) => {
      x.value = Math.max(-140, Math.min(140, sx.value + e.translationX));
      y.value = Math.max(-240, Math.min(240, sy.value + e.translationY));
    })
    .onEnd((e) => {
      lift.value = withSpring(0, { damping: 9, stiffness: 260 });
      if (Math.hypot(e.translationX, e.translationY) < 6) runOnJS(toggle)();
      else {
        runOnJS(dropBuzz)();
        runOnJS(save)(Math.round(x.value), Math.round(y.value));
      }
    });

  const outer = useAnimatedStyle(() => ({
    zIndex: lift.value > 0 ? 20 : 0,
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${interpolate(lift.value, [0, 1], [r, 0])}deg` }, { scale: 1 + lift.value * 0.06 }],
  }));
  const front = useAnimatedStyle(() => ({ opacity: flip.value < 90 ? 1 : 0, transform: [{ perspective: 900 }, { rotateY: `${flip.value}deg` }] }));
  const rear = useAnimatedStyle(() => ({ opacity: flip.value >= 90 ? 1 : 0, transform: [{ perspective: 900 }, { rotateY: `${flip.value - 180}deg` }] }));

  const fill = fillOf(t, color);
  const faces = (
    <View>
      <Animated.View style={[stickerFace(t, fill), { padding: 16 }, face, front]} pointerEvents={flipped ? 'none' : 'auto'}>
        {children}
        {stamp ? <Stamp text={stamp} /> : null}
      </Animated.View>
      {back ? (
        <Animated.View
          style={[stickerFace(t, '#FFFFFF'), { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, padding: 16 }, rear]}
          pointerEvents={flipped ? 'auto' : 'none'}>
          {back}
        </Animated.View>
      ) : null}
    </View>
  );

  return (
    <Animated.View entering={stickIn(index)} style={style}>
      <GestureDetector gesture={drag}>
        <Animated.View
          style={outer}
          accessibilityLabel={onPress ? undefined : label}
          accessibilityActions={back ? [{ name: 'flip', label: flipped ? 'Flip to front' : 'Flip over' }] : undefined}
          onAccessibilityAction={(e) => e.nativeEvent.actionName === 'flip' && toggle()}>
          {onPress ? (
            <Pressable onPress={flipped ? undefined : onPress} accessibilityRole="button" accessibilityLabel={label}>
              {faces}
            </Pressable>
          ) : (
            faces
          )}
          {/* sibling of the pressable, never inside it: a button can't hold a button */}
          {back ? <FlipButton onPress={toggle} ink={flipped ? tileInk : inkOf(t, color)} /> : null}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

function FlipButton({ onPress, ink }: { onPress: () => void; ink: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Flip sticker"
      style={{ position: 'absolute', top: 10, right: 12, width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
      <Txt style={{ fontSize: 20, fontWeight: '800', color: ink, opacity: 0.7 }}>↻</Txt>
    </Pressable>
  );
}

/** Rubber stamp slammed onto a sticker: ATTENDED! / SKIPPED. */
export function Stamp({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        entering={new Keyframe({
          0: { opacity: 0, transform: [{ scale: 2.2 }, { rotate: '-16deg' }] },
          100: { opacity: 1, transform: [{ scale: 1 }, { rotate: '-12deg' }], easing: Easing.out(Easing.cubic) },
        })
          .duration(260)
          .reduceMotion(RM)}
        style={{ borderWidth: 3, borderStyle: 'dashed', borderColor: t.danger, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: 'rgba(255,255,255,0.88)' }}>
        <Txt style={{ fontSize: 26, fontWeight: '800', letterSpacing: 1, color: t.danger }}>{text}</Txt>
      </Animated.View>
    </View>
  );
}

/** Round ✓ / ✕ sticker button. */
export function RoundButton({ label, a11y, onPress, filled, ink }: { label: string; a11y: string; onPress: () => void; filled?: boolean; ink?: string }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => ({
        width: 52,
        height: 52,
        borderRadius: 26,
        borderWidth: 4,
        borderColor: t.edge,
        backgroundColor: filled ? tileInk : '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: `0px 6px 12px -5px ${t.shadow}`,
        transform: [{ scale: pressed ? 0.9 : 1 }],
      })}>
      <Txt style={{ fontSize: 22, fontWeight: '800', color: ink ?? (filled ? '#FFFFFF' : tileInk) }}>{label}</Txt>
    </Pressable>
  );
}

/** A scribbled note in the margin. */
export function Hand({ children, size = 24, rotate = -3, color, style }: { children: React.ReactNode; size?: number; rotate?: number; color?: string; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <Animated.View
      entering={FadeInDown.duration(500).delay(500).reduceMotion(RM)}
      style={[{ transform: [{ rotate: `${rotate}deg` }] }, style]}>
      <Txt hand style={{ fontSize: size, lineHeight: size * 1.05, color: color ?? t.text }}>
        {children}
      </Txt>
    </Animated.View>
  );
}

/** Starburst sticker for trouble (below 75%): three rotated squares make a 12-point star. */
export function Burst({ size = 150, color, children }: { size?: number; color: string; children: React.ReactNode }) {
  const t = useTheme();
  const sq = (s: number, c: string, shadow?: boolean) =>
    [0, 30, 60].map((d) => (
      <View key={d} style={{ position: 'absolute', width: s, height: s, left: (size - s) / 2, top: (size - s) / 2, backgroundColor: c, borderRadius: 4, transform: [{ rotate: `${d}deg` }], boxShadow: shadow ? `0px 8px 14px -6px ${t.shadow}` : undefined }} />
    ));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {sq(size * 0.74, t.edge, true)}
      {sq(size * 0.74 - 10, color)}
      {children}
    </View>
  );
}

/** Washi tape strip: day tabs, labels. */
export function Tape({ children, color, active, rotate = -2, style }: { children: React.ReactNode; color?: string; active?: boolean; rotate?: number; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          paddingHorizontal: 10,
          paddingVertical: 6,
          backgroundColor: color ?? (t.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(17,17,17,0.08)'),
          opacity: active === false ? 0.85 : 1,
          transform: [{ rotate: `${rotate}deg` }],
        },
        style,
      ]}>
      {children}
    </View>
  );
}

/** Striped tape progress bar. */
export function TapeBar({ value, color }: { value: number; color: string }) {
  const t = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={{ height: 16, borderRadius: 3, overflow: 'hidden', backgroundColor: t.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(17,17,17,0.08)', transform: [{ rotate: '-0.6deg' }] }}>
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: color, overflow: 'hidden', flexDirection: 'row' }}>
        {Array.from({ length: 40 }, (_, i) => (
          <View key={i} style={{ width: 5, height: 30, marginLeft: 7, marginTop: -6, backgroundColor: 'rgba(255,255,255,0.35)', transform: [{ rotate: '30deg' }] }} />
        ))}
      </View>
    </View>
  );
}
