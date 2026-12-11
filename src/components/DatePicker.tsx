import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { monthGrid } from '../api/calendar';
import { tileInk, useTheme } from '../theme';
import { haptic } from '../theme/haptics';
import { Press } from './Press';
import { stickerFace } from './Sticker';
import { Txt } from './Txt';

const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** A month calendar on a sticker. Tap a day to pick it; tap outside to close. */
export function DatePicker({ value, onPick, onClose }: { value: Date; onPick: (d: Date) => void; onClose: () => void }) {
  const t = useTheme();
  const [m, setM] = useState({ y: value.getFullYear(), mo: value.getMonth() });
  const today = new Date();
  const shift = (n: number) => setM(({ y, mo }) => ({ y: y + Math.floor((mo + n) / 12), mo: (((mo + n) % 12) + 12) % 12 }));
  const title = new Date(m.y, m.mo, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }).toLowerCase();

  const arrow = (label: string, n: number, a11y: string) => (
    <Press onPress={() => shift(n)} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={8} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
      <Txt style={{ fontSize: 18, fontWeight: '800', color: t.text }}>{label}</Txt>
    </Press>
  );

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityLabel="Close calendar" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 20 }}>
        {/* stops taps on the card from closing it */}
        <Pressable onPress={() => {}} accessible={false}>
          <Animated.View entering={ZoomIn.springify().damping(14)} style={[stickerFace(t, t.paper), { padding: 16, transform: [{ rotate: '-1.5deg' }] }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              {arrow('‹', -1, 'Previous month')}
              <Txt accessibilityRole="header" style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.6, color: t.text }}>{title}</Txt>
              {arrow('›', 1, 'Next month')}
            </View>
            <View style={{ flexDirection: 'row' }}>
              {['m', 't', 'w', 't', 'f', 's', 's'].map((d, i) => (
                <Txt key={i} style={{ width: `${100 / 7}%`, textAlign: 'center', fontSize: 12, fontWeight: '700', color: t.textMuted }}>{d}</Txt>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
              {monthGrid(m.y, m.mo).map((d, i) => {
                if (!d) return <View key={i} style={{ width: `${100 / 7}%` }} />;
                const on = same(d, value);
                const now = same(d, today);
                return (
                  <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 }}>
                    <Press
                      onPress={() => {
                        haptic.select();
                        onPick(d);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={d.toDateString()}
                      accessibilityState={{ selected: on }}
                      style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.colors.sage : 'transparent', borderWidth: now ? 2 : 0, borderColor: tileInk }}>
                      <Txt style={{ fontSize: 15, fontWeight: on || now ? '800' : '600', color: on ? tileInk : t.text }}>{d.getDate()}</Txt>
                    </Press>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
