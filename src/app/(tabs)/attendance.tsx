import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { peek } from '../../api/cache';
import { budget, svc } from '../../api/services';
import type { AttendanceCourse, AttendanceSummary } from '../../api/types';
import { Page } from '../../components/Page';
import { Burst, Hand, inkOf, stickIn, Sticker, type Fill } from '../../components/Sticker';
import { PillButton } from '../../components/Tile';
import { Txt } from '../../components/Txt';
import { shortName, WhatIf } from '../../components/WhatIf';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { useMarks, withMarks } from '../../store/marks';
import { useTheme } from '../../theme';

const open = (c: AttendanceCourse) => router.push({ pathname: '/subject/[code]', params: { code: c.courseCode } });

export default function Attendance() {
  const t = useTheme();
  const fg = useForeground();
  const { data, loading, refreshing, refresh } = useAsync((force) => svc.attendance(force), [fg], peek<AttendanceSummary>('attendance')?.data ?? null);
  const subjectColor = useSubjectColor();
  const { marks } = useMarks();
  // Tightest first: below 75% (most classes to make up first), then by how many you can miss; ties by percentage.
  const slack = (c: AttendanceCourse) => {
    const b = budget(c.present, c.total);
    return b.safe ? b.n : -b.n - 1;
  };
  const courses = (data?.courses ?? [])
    .map((c) => withMarks(c, marks))
    .sort((a, b) => slack(a) - slack(b) || a.present * b.total - b.present * a.total);

  return (
    <Page title="attendance" note={courses.length ? 'tightest first ↓' : undefined} refreshing={refreshing} onRefresh={refresh}>
      {loading || !data ? (
        <Hand size={28}>counting your classes…</Hand>
      ) : courses.length ? (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-start', marginTop: -52, marginBottom: 16 }}>
            <PillButton small label="plan a bunk" a11y="Open the bunk planner" onPress={() => router.push('/plan')} />
          </View>
          {/* fills the screen so a sticker dragged below the last row can still be grabbed (iOS only touches inside the parent) */}
          <View style={{ flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', justifyContent: 'space-between', rowGap: 18 }}>
            {courses.map((c, i) => {
              const b = budget(c.present, c.total);
              return b.safe ? <Safe key={c.courseCode} c={c} n={b.n} color={subjectColor(c.courseName)} index={i} /> : <Trouble key={c.courseCode} c={c} n={b.n} index={i} />;
            })}
          </View>
        </>
      ) : (
        <Sticker id="att-none" color="paper">
          <Txt style={{ fontSize: 18, fontWeight: '700', color: t.text }}>No subject-wise data yet. Overall: {data.overallPercent}%</Txt>
        </Sticker>
      )}
    </Page>
  );
}

/** A subject with room to spare: big percentage, how many you can skip. Flip for the skip check. */
function Safe({ c, n, color, index }: { c: AttendanceCourse; n: number; color: Fill; index: number }) {
  const t = useTheme();
  const ink = inkOf(t, color);
  return (
    <Sticker
      id={`a-${c.courseCode}`}
      color={color}
      index={index}
      style={{ width: '48%' }}
      face={{ padding: 14 }}
      onPress={() => open(c)}
      label={`${c.courseName}, ${c.percent} percent, ${n ? `can skip ${n}` : "can't skip any"}`}
      back={<WhatIf course={c} compact />}>
      <Txt style={{ fontSize: 44, lineHeight: 46, fontWeight: '800', letterSpacing: -2.5, color: ink, paddingRight: 18 }} numberOfLines={1}>
        {c.percent}%
      </Txt>
      <Txt style={{ fontSize: 14, lineHeight: 16, fontWeight: '700', color: ink, marginTop: 6 }} numberOfLines={2}>{c.courseName}</Txt>
      <Txt style={{ fontSize: 12, fontWeight: '700', color: ink, opacity: 0.8, marginTop: 4 }}>
        {n ? `skip ${n}` : 'skip none!'} · {c.present}/{c.total}
      </Txt>
    </Sticker>
  );
}

/** Below 75%: a red starburst and a speech bubble with the way back. */
function Trouble({ c, n, index }: { c: AttendanceCourse; n: number; index: number }) {
  const t = useTheme();
  return (
    <Animated.View entering={stickIn(index)} style={{ width: '48%', alignItems: 'center' }}>
      <Pressable onPress={() => open(c)} accessibilityRole="button" accessibilityLabel={`${c.courseName}, ${c.percent} percent, below 75. Attend ${n} in a row.`}>
        <Burst size={164} color={t.danger}>
          <View style={{ alignItems: 'center', transform: [{ rotate: '-6deg' }] }}>
            <Txt style={{ fontSize: 44, lineHeight: 44, fontWeight: '800', letterSpacing: -2, color: '#FFFFFF' }}>{c.percent}%</Txt>
            <Txt style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>{shortName(c.courseName)}</Txt>
          </View>
        </Burst>
      </Pressable>
      <View style={{ marginTop: -10, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 2, borderColor: '#111111', paddingHorizontal: 10, paddingVertical: 6, transform: [{ rotate: '2deg' }] }}>
        <Txt hand style={{ fontSize: 20, lineHeight: 20, color: '#111111' }}>uh oh, attend {n} in a row</Txt>
      </View>
    </Animated.View>
  );
}
