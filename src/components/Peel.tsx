import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, View, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tileInk, useTheme } from '../theme';
import { haptic } from '../theme/haptics';
import { stickIn, tiltOf } from './Sticker';
import { Txt } from './Txt';

const CORNER = 26;
const peeledBuzz = haptic.success; // plain ref for runOnJS inside the worklet

/**
 * Sticky note with a curled corner. Drag the corner toward the middle to peel
 * it; past halfway it comes off and onPeel runs (the screen offers undo).
 */
export function StickyNote({
  id,
  color,
  index = 0,
  onPress,
  onPeel,
  label,
  style,
  children,
}: {
  id: string;
  color: string;
  index?: number;
  onPress?: () => void;
  onPeel: () => void;
  label: string;
  style?: ViewStyle;
  children: React.ReactNode;
}) {
  const t = useTheme();
  const [box, setBox] = useState({ w: 300, h: 100 });
  const max = Math.min(box.w, box.h) - CORNER; // the curl never grows past the note
  const p = useSharedValue(0); // 0 flat .. 1 fully peeled
  const gone = useSharedValue(0);
  const r = tiltOf(id, 2); // computed on JS; the worklet below only reads the number

  const peel = Gesture.Pan()
    .hitSlop({ top: 12, left: 12, right: 8, bottom: 8 })
    .onUpdate((e) => {
      p.value = Math.max(0, Math.min(1, (-e.translationX - e.translationY) / (max * 1.5)));
    })
    .onFinalize(() => {
      if (p.value > 0.5) {
        runOnJS(peeledBuzz)();
        p.value = withTiming(1, { duration: 120 });
        gone.value = withTiming(1, { duration: 320 }, (done) => {
          if (done) runOnJS(onPeel)();
        });
      } else p.value = withSpring(0, { damping: 12 });
    });

  const size = useAnimatedStyle(() => {
    const s = CORNER + p.value * max;
    return { borderTopWidth: s, borderRightWidth: s };
  });
  const fly = useAnimatedStyle(() => ({
    opacity: 1 - gone.value,
    transform: [{ translateX: -gone.value * 420 }, { translateY: -gone.value * 120 }, { rotate: `${r - gone.value * 25}deg` }],
  }));

  return (
    <Animated.View entering={stickIn(index)} style={style}>
      <Animated.View
        style={fly}
        accessibilityActions={[{ name: 'peel', label: 'Hide' }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'peel' && onPeel()}>
        <Pressable
          onPress={onPress}
          accessibilityRole={onPress ? 'button' : undefined}
          accessibilityLabel={label}
          accessibilityHint="Peel the corner to hide it"
          onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
          style={{ backgroundColor: color, borderRadius: 4, padding: 16, paddingRight: 30, boxShadow: `0px 10px 16px -8px ${t.shadow}` }}>
          {children}
        </Pressable>
        <GestureDetector gesture={peel}>
          <Animated.View
            style={[
              { position: 'absolute', right: 0, bottom: 0, width: 0, height: 0, borderTopColor: 'rgba(255,255,255,0.75)', borderRightColor: t.bg },
              size,
            ]}
          />
        </GestureDetector>
      </Animated.View>
    </Animated.View>
  );
}

/** "Hidden · undo" pill above the tab bar. */
export function UndoToast({ text, onUndo, onDone }: { text: string; onUndo: () => void; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${text}. Undo available.`);
    timer.current = setTimeout(onDone, 4500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [text, onDone]);
  return (
    <Animated.View
      entering={FadeInDown.duration(200).reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.duration(140).reduceMotion(ReduceMotion.System)}
      style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 92, alignItems: 'center', zIndex: 30 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: tileInk, borderRadius: 999, paddingLeft: 18, paddingRight: 6, paddingVertical: 6, borderWidth: 3, borderColor: '#FFFFFF' }}>
        <Txt style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>{text}</Txt>
        <Pressable onPress={() => (haptic.tap(), onUndo())} accessibilityRole="button" accessibilityLabel="Undo" style={{ backgroundColor: '#D7FF3A', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
          <Txt style={{ color: tileInk, fontSize: 14, fontWeight: '800' }}>undo</Txt>
        </Pressable>
      </View>
    </Animated.View>
  );
}
