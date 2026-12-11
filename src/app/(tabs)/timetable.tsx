import { useState } from 'react';
import { Linking, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { peek } from '../../api/cache';
import { freeDay } from '../../api/quips';
import { weeksFrom } from '../../api/calendar';
import { isoDate, monday, svc, ttKey } from '../../api/services';
import type { AttendanceSummary, ClassSlot } from '../../api/types';
import { DatePicker } from '../../components/DatePicker';
import { Page } from '../../components/Page';
import { Press } from '../../components/Press';
import { Hand, stickerFace, Tape } from '../../components/Sticker';
import { PillButton, StatusBadge, statusOf } from '../../components/Tile';
import { Txt } from '../../components/Txt';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { matchCourse } from '../../store/marks';
import { tileInk, useTheme } from '../../theme';
import { crossfade, enter, pageIn } from '../../theme/motion';

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Timetable() {
  const t = useTheme();
  const fg = useForeground();
  const [week, setWeek] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const { data, loading, refreshing, refresh } = useAsync(() => svc.timetable(week), [week, fg], peek<ClassSlot[]>(ttKey(week))?.data ?? null);
  const subjectColor = useSubjectColor();
  const courses = peek<AttendanceSummary>('attendance')?.data.courses ?? [];

  const mon = monday(week);
  const dates = Array.from({ length: 7 }, (_, i) => new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
  const now = new Date();
  const today = isoDate(now);
  const [day, setDay] = useState(today);
  const selected = dates.find((d) => isoDate(d) === day) ?? dates[0];
  // Either arrow lands on that week's Monday.
  const goWeek = (w: number) => {
    setDir(w >= week ? 1 : -1);
    setWeek(w);
    setDay(isoDate(monday(w)));
  };
  const goToday = () => {
    setDir(week > 0 ? -1 : 1);
    setWeek(0);
    setDay(today);
  };
  const [picking, setPicking] = useState(false);
  const pick = (d: Date) => {
    const w = weeksFrom(now, d);
    setPicking(false);
    setDir(w >= week ? 1 : -1);
    setWeek(w);
    setDay(isoDate(d));
  };
  const onToday = week === 0 && day === today;
  const sel = isoDate(selected);
  const slots = (data ?? []).filter((c) => c.date === sel).sort((a, b) => a.start.localeCompare(b.start));
  const fmt = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const classesOn = (iso: string) => (data ?? []).filter((c) => c.date === iso).length;

  const pill = (label: string, onPress: () => void, a11y: string, fill?: string) => (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={6}
      style={{ backgroundColor: fill ?? t.paper, borderWidth: 3, borderColor: t.edge, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, boxShadow: `0px 6px 12px -6px ${t.shadow}` }}>
      <Txt style={{ fontSize: 15, fontWeight: '800', color: fill ? tileInk : t.text }}>{label}</Txt>
    </Press>
  );

  return (
    <Page
      eyebrow={week === 0 ? 'this week' : `${fmt(dates[0])} – ${fmt(dates[6])}`}
      onEyebrow={() => setPicking(true)}
      title="week"
      refreshing={refreshing}
      onRefresh={refresh}
      right={
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingBottom: 8 }}>
          {!onToday && pill('today', goToday, 'Go to today', t.colors.butter)}
          {pill('‹', () => goWeek(week - 1), 'Previous week')}
          {pill('›', () => goWeek(week + 1), 'Next week')}
        </View>
      }>
      {/* washi-tape day tabs */}
      <Animated.View key={`w${week}`} entering={pageIn(dir)} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: -6, zIndex: 2 }}>
        {dates.map((d, i) => {
          const iso = isoDate(d);
          const active = iso === sel;
          const lit = active || iso === today;
          const n = classesOn(iso);
          return (
            <Press key={iso} onPress={() => setDay(iso)} accessibilityRole="tab" accessibilityLabel={`${d.toDateString()}, ${n} classes`} accessibilityState={{ selected: active }} hitSlop={4}>
              <Tape
                rotate={active ? -4 : i % 2 ? 2 : -2}
                color={active ? t.colors.sage : iso === today ? t.colors.butter : undefined}
                style={{ width: 44, alignItems: 'center', paddingHorizontal: 0, paddingVertical: 7, marginTop: active ? 0 : 4 }}>
                <Txt style={{ fontSize: 11, fontWeight: '700', color: lit ? tileInk : t.textMuted }}>{d.toLocaleDateString('en-US', { weekday: 'short' }).toLowerCase()}</Txt>
                <Txt style={{ fontSize: 18, lineHeight: 20, fontWeight: '800', color: lit ? tileInk : t.text }}>{d.getDate()}</Txt>
                <View style={{ flexDirection: 'row', gap: 2, height: 4, marginTop: 3 }}>
                  {Array.from({ length: Math.min(n, 4) }, (_, k) => (
                    <View key={k} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: lit ? tileInk : t.textMuted }} />
                  ))}
                </View>
              </Tape>
            </Press>
          );
        })}
      </Animated.View>

      {/* the notebook page for the selected day */}
      <Animated.View
        key={sel}
        entering={crossfade}
        style={[stickerFace(t, t.mode === 'dark' ? '#1B1B19' : '#FFFFFF', 12), { borderRadius: 18, paddingTop: 18, paddingBottom: 10, overflow: 'hidden' }]}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 66, width: 2, backgroundColor: 'rgba(227,23,10,0.35)' }} />
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingLeft: 78, paddingRight: 16, paddingBottom: 8 }}>
          <Txt style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.6, color: t.text }}>{selected.toLocaleDateString('en-IN', { weekday: 'long' }).toLowerCase()}</Txt>
          {slots.length > 0 && (
            <Txt style={{ fontSize: 13, fontWeight: '600', color: t.textMuted }}>
              {slots.length} class{slots.length > 1 ? 'es' : ''} · {slots[0].start}–{slots[slots.length - 1].end}
            </Txt>
          )}
        </View>
        {loading ? (
          <Line>
            <Hand>flipping pages…</Hand>
          </Line>
        ) : slots.length === 0 ? (
          <Line>
            <Hand size={26}>{freeDay(sel)}</Hand>
          </Line>
        ) : (
          slots.map((c, i) => {
            const m = matchCourse(courses, c.courseName);
            const live = sel === today && c.start <= hm(now) && hm(now) < c.end;
            return (
              <Animated.View key={c.id} entering={enter(i)}>
                <Line margin={<Txt hand style={{ fontSize: 24, lineHeight: 24, color: live ? t.danger : t.text }}>{c.start}</Txt>}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: t.colors[subjectColor(c.courseName)], borderWidth: 2, borderColor: t.edge }} />
                    {live && (
                      <View style={{ backgroundColor: t.danger, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}>
                        <Txt style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>now</Txt>
                      </View>
                    )}
                    {m && <StatusBadge status={statusOf(m.present, m.total)} />}
                  </View>
                  <Txt style={{ fontSize: 17, lineHeight: 20, fontWeight: '800', color: t.text, marginTop: 4 }}>{c.courseName}</Txt>
                  <Txt style={{ fontSize: 13, fontWeight: '600', color: t.textMuted, marginTop: 2 }}>{[c.room, c.faculty, `till ${c.end}`].filter(Boolean).join(' · ')}</Txt>
                  {c.link && (
                    <View style={{ flexDirection: 'row', marginTop: 8 }}>
                      <PillButton small filled label="join online ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />
                    </View>
                  )}
                </Line>
              </Animated.View>
            );
          })
        )}
      </Animated.View>
      {slots.length >= 5 ? (
        <Hand rotate={3} style={{ alignSelf: 'flex-end', marginTop: 10, marginRight: 8 }}>
          long day :(
        </Hand>
      ) : null}
      {picking ? <DatePicker value={selected} onPick={pick} onClose={() => setPicking(false)} /> : null}
    </Page>
  );
}

/** One ruled line of the notebook: time in the margin, the class after it. */
function Line({ margin, children }: { margin?: React.ReactNode; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: t.mode === 'dark' ? 'rgba(120,160,255,0.18)' : 'rgba(61,91,255,0.18)', paddingVertical: 12 }}>
      <View style={{ width: 66, alignItems: 'center', paddingTop: 2 }}>{margin}</View>
      <View style={{ flex: 1, paddingLeft: 12, paddingRight: 14 }}>{children}</View>
    </View>
  );
}
