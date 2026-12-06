import { Redirect } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { Press } from '../../components/Press';
import { Txt } from '../../components/Txt';
import { useAuth } from '../../store/auth';
import { tileInk, useTheme } from '../../theme';
import { haptic } from '../../theme/haptics';
import { useShake } from '../../hooks/useShake';
import { getPrefs, setPrefs } from '../../store/prefs';

const LABEL: Record<string, string> = { index: 'today', attendance: 'attendance', timetable: 'week', lms: 'lms' };

/** A sticker strip of tabs: the current tab is a lime sticker on an ink pill. */
function StickerTabs({ state, navigateToTab, insets }: BottomTabBarProps) {
  const t = useTheme();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 10, alignItems: 'center' }}>
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', gap: 4, padding: 5, borderRadius: 999, backgroundColor: tileInk, borderWidth: 3, borderColor: t.edge, boxShadow: `0px 10px 22px -8px ${t.shadow}` }}>
        {state.routes.map((r, i) => {
          const on = state.index === i;
          return (
            <Press
              key={r.key}
              onPress={() => {
                if (on) return;
                haptic.select();
                navigateToTab(r.key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={LABEL[r.name] ?? r.name}
              hitSlop={4}
              scaleTo={0.92}
              style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: on ? t.colors.sage : 'transparent', transform: [{ rotate: on ? '-3deg' : '0deg' }] }}>
              <Txt style={{ fontSize: 15, fontWeight: on ? '800' : '600', color: on ? tileInk : '#FFFFFF', opacity: on ? 1 : 0.75 }}>{LABEL[r.name] ?? r.name}</Txt>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { signedIn } = useAuth();
  // shake the phone: every dragged sticker springs back home
  useShake(() => {
    if (Object.keys(getPrefs().pos).length === 0) return;
    haptic.success();
    setPrefs({ pos: {} });
  });
  if (!signedIn) return <Redirect href="/login" />;
  return (
    <Tabs tabBar={(p) => <StickerTabs {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="attendance" />
      <Tabs.Screen name="timetable" />
      <Tabs.Screen name="lms" />
    </Tabs>
  );
}
