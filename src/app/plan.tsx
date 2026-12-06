import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { peek } from '../api/cache';
import { bunk } from '../api/plan';
import { isoDate, svc, ttKey } from '../api/services';
import type { AttendanceSummary, ClassSlot } from '../api/types';
import { Back } from '../components/Back';
import { Hand, inkOf, Paper, Sticker } from '../components/Sticker';
import { Txt } from '../components/Txt';
import { shortName } from '../components/WhatIf';
import { useAsync } from '../hooks/useAsync';
import { useMarks, withMarks } from '../store/marks';
import { useTheme } from '../theme';
import { haptic } from '../theme/haptics';

const WEEKS = [0, 1, 2];
const cached = () => WEEKS.flatMap((w) => peek<ClassSlot[]>(ttKey(w))?.data ?? []);

/** Bunk planner: tap the days you'll skip, see every subject's attendance after. */
export default function Plan() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { marks } = useMarks();
  const att = useAsync(() => svc.attendance(), [], peek<AttendanceSummary>('attendance')?.data ?? null);
  const tt = useAsync(() => Promise.all(WEEKS.map((w) => svc.timetable(w))).then((w) => w.flat()), [], cached().length ? cached() : null);
  const [skip, setSkip] = useState<string[]>([]);

  const now = new Date();
  const today = isoDate(now);
  const nowHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const upcoming = (tt.data ?? []).filter((s) => s.date > today || (s.date === today && s.start > nowHM));
  const days = [...new Set(upcoming.map((s) => s.date))].sort();
  const courses = (att.data?.courses ?? []).map((c) => withMarks(c, marks));
  const rows = bunk(courses, upcoming, skip).filter((r) => r.missed > 0);
  const sinking = rows.filter((r) => !r.ok && r.missed > 0);

  const toggle = (d: string) => {
    haptic.select();
    setSkip((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d]));
  };

  return (
    <Paper style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 40, gap: 18 }}>
        <Back label="Back to attendance" />
        <View>
          <Txt accessibilityRole="header" style={{ fontSize: 52, lineHeight: 52, fontWeight: '800', letterSpacing: -3, color: t.text }}>
            bunk planner
          </Txt>
          <Hand size={24} style={{ marginTop: 4 }}>tap the days you&apos;ll skip</Hand>
        </View>

        {!tt.data ? (
          <Hand size={26}>reading your timetable…</Hand>
        ) : days.length === 0 ? (
          <Hand size={26}>no classes in the next few weeks to skip!</Hand>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {days.map((d, i) => {
              const on = skip.includes(d);
              const date = new Date(`${d}T00:00:00`);
              const n = upcoming.filter((s) => s.date === d).length;
              return (
                <Sticker
                  key={d}
                  id={`bp-${d}`}
                  fixed
                  index={i}
                  color={on ? 'rose' : 'paper'}
                  style={{ width: 96 }}
                  face={{ padding: 10, alignItems: 'center' }}
                  onPress={() => toggle(d)}
                  label={`${date.toDateString()}, ${n} classes${on ? ', skipping' : ''}`}>
                  <Txt style={{ fontSize: 13, fontWeight: '800', color: on ? t.on.rose : t.textMuted }}>
                    {date.toLocaleDateString('en-IN', { weekday: 'short' }).toLowerCase()}
                  </Txt>
                  <Txt style={{ fontSize: 34, lineHeight: 36, fontWeight: '800', letterSpacing: -1.5, color: on ? t.on.rose : t.text }}>{date.getDate()}</Txt>
                  <Txt style={{ fontSize: 11, fontWeight: '700', color: on ? t.on.rose : t.textMuted }}>
                    {on ? 'skip!' : `${date.toLocaleDateString('en-IN', { month: 'short' }).toLowerCase()} · ${n}`}
                  </Txt>
                </Sticker>
              );
            })}
          </View>
        )}

        {skip.length > 0 && rows.length > 0 ? (
          <View style={{ gap: 12 }}>
            <Hand size={26} color={sinking.length ? t.danger : t.text}>
              {sinking.length ? `${sinking.map((r) => shortName(r.courseName)).join(', ')} drop${sinking.length === 1 ? 's' : ''} below 75%!` : 'all safe, go have fun :)'}
            </Hand>
            {rows.map((r, i) => {
              const color = r.ok ? 'paper' : 'rose'; // pink means trouble here, so safe rows stay plain
              const ink = inkOf(t, color);
              return (
                <Sticker key={r.courseName} id={`bpr-${r.courseName}`} fixed index={i} color={color} face={{ padding: 14 }} label={`${r.courseName}: ${r.now}% now, ${r.after}% after missing ${r.missed}`}>
                  <Txt style={{ fontSize: 15, lineHeight: 18, fontWeight: '800', color: ink }} numberOfLines={2}>{r.courseName}</Txt>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
                    <Txt style={{ fontSize: 16, fontWeight: '700', color: ink, opacity: 0.7 }}>{r.now}% →</Txt>
                    <Txt style={{ fontSize: 34, lineHeight: 36, fontWeight: '800', letterSpacing: -1.5, color: ink }}>{r.after}%</Txt>
                    <Txt style={{ fontSize: 13, fontWeight: '700', color: ink, opacity: 0.8 }}>miss {r.missed}</Txt>
                  </View>
                </Sticker>
              );
            })}
            <Txt style={{ fontSize: 12, color: t.textMuted }}>Assumes you attend every other class until your last skip day.</Txt>
          </View>
        ) : null}
      </ScrollView>
    </Paper>
  );
}
