import { useLocalSearchParams } from 'expo-router';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { peek } from '../../api/cache';
import { budget, pct, svc } from '../../api/services';
import type { LmsDeadline } from '../../api/types';
import { Back } from '../../components/Back';
import { Hand, inkOf, Paper, Sticker } from '../../components/Sticker';
import { Txt } from '../../components/Txt';
import { deadlineFor } from '../../components/WhatIf';
import { useAsync } from '../../hooks/useAsync';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { useMarks, withMarks } from '../../store/marks';
import { setPrefs, usePrefs } from '../../store/prefs';
import { font, tileInk, useTheme } from '../../theme';

const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const green = '#2BB673';

/** One subject: percentage, every class so far, the skip / go check, your note, then each session. */
export default function Subject() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { data } = useAsync(() => svc.attendance());
  const dl = useAsync(() => svc.lmsDeadlines(), [], peek<LmsDeadline[]>('lms:deadlines')?.data ?? null);
  const { marks } = useMarks();
  const notes = usePrefs().notes;
  const found = data?.courses.find((x) => x.courseCode === code);
  const c = found && withMarks(found, marks);
  const subjectColor = useSubjectColor();

  if (!c)
    return (
      <Paper style={{ paddingTop: insets.top + 10, paddingHorizontal: 16 }}>
        <Back label="Back to attendance" />
        <Hand size={26} style={{ marginTop: 24 }}>{data ? 'subject not found' : 'loading…'}</Hand>
      </Paper>
    );

  const b = budget(c.present, c.total);
  const color = subjectColor(c.courseName);
  const ink = inkOf(t, color);
  const skip = pct(c.present, c.total + 1);
  const due = deadlineFor(c.courseName, dl.data);

  return (
    <Paper style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 40, gap: 16 }}>
        <Back label="Back to attendance" />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
          <Txt accessibilityRole="header" style={{ flex: 1, fontSize: 40, lineHeight: 40, fontWeight: '800', letterSpacing: -2, color: t.text }}>
            {c.courseName}
          </Txt>
          <Sticker id={`sp-${c.courseCode}`} color={color} tilt={7} face={{ padding: 12 }}>
            <Txt style={{ fontSize: 34, lineHeight: 34, fontWeight: '800', letterSpacing: -1.5, color: ink }}>{c.percent}%</Txt>
            <Txt style={{ fontSize: 12, fontWeight: '700', color: ink }}>
              {c.present} of {c.total}
            </Txt>
          </Sticker>
        </View>

        <Sticker id={`pc-${c.courseCode}`} color="paper" tilt={-1.5} index={1}>
          <Txt style={{ fontSize: 13, fontWeight: '700', color: t.textMuted }}>every class so far</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 10 }} accessibilityLabel={`${c.present} present, ${c.total - c.present} absent`}>
            {[...c.sessions].reverse().map((s, i) => (
              <View
                key={i}
                style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: s.present ? green : t.danger, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${((i * 37) % 20) - 10}deg` }] }}>
                <Txt style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>{s.present ? '✓' : '✕'}</Txt>
              </View>
            ))}
          </View>
        </Sticker>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Sticker id={`ws-${c.courseCode}`} color="sage" tilt={-4} index={2} style={{ flex: 1 }}>
            <Txt style={{ fontSize: 12, fontWeight: '700', color: t.on.sage }}>if I skip next</Txt>
            <Txt style={{ fontSize: 34, fontWeight: '800', letterSpacing: -1.5, color: skip >= 75 ? t.on.sage : t.danger, marginTop: 2 }}>{skip}%</Txt>
            <Txt style={{ fontSize: 12, fontWeight: '700', color: skip >= 75 ? t.on.sage : t.danger }}>{skip >= 75 ? 'still safe' : 'below the line!'}</Txt>
          </Sticker>
          <Sticker id={`wg-${c.courseCode}`} color="sky" tilt={4} index={3} style={{ flex: 1 }}>
            <Txt style={{ fontSize: 12, fontWeight: '700', color: t.on.sky }}>if I go</Txt>
            <Txt style={{ fontSize: 34, fontWeight: '800', letterSpacing: -1.5, color: t.on.sky, marginTop: 2 }}>{pct(c.present + 1, c.total + 1)}%</Txt>
            <Txt style={{ fontSize: 12, fontWeight: '700', color: t.on.sky }}>{b.safe ? `skip ${b.n} total` : `${b.n} more in a row`}</Txt>
          </Sticker>
        </View>

        {due ? <Hand rotate={-2}>due: {due.title}</Hand> : null}

        <View style={{ backgroundColor: t.colors.butter, borderRadius: 4, padding: 16, transform: [{ rotate: '1.5deg' }], boxShadow: `0px 10px 16px -8px ${t.shadow}` }}>
          <Txt style={{ fontSize: 12, fontWeight: '700', color: tileInk, opacity: 0.7 }}>my note</Txt>
          <TextInput
            value={notes[c.courseName] ?? ''}
            onChangeText={(v) => setPrefs((p) => ({ notes: { ...p.notes, [c.courseName]: v } }))}
            placeholder="tap to write…"
            placeholderTextColor="rgba(17,17,17,0.45)"
            multiline
            accessibilityLabel={`Note for ${c.courseName}`}
            style={{ fontFamily: font.hand, fontSize: 28, lineHeight: 30, color: tileInk, minHeight: 64, marginTop: 4, padding: 0 }}
          />
        </View>
        <Hand rotate={3} size={20} style={{ alignSelf: 'flex-end', marginTop: -6 }}>
          notes stay on this subject
        </Hand>

        <Sticker id={`dd-${c.courseCode}`} color="paper" tilt={0} index={4} face={{ paddingVertical: 6 }}>
          {c.sessions.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: t.grey }}>
              <Txt style={{ flex: 1, fontSize: 15, fontWeight: '700', color: t.text }}>{day(s.date)}</Txt>
              <Txt style={{ fontSize: 13, color: t.textMuted, marginRight: 12, fontVariant: ['tabular-nums'] }}>{s.time}</Txt>
              <Txt style={{ fontSize: 13, fontWeight: '800', color: s.present ? green : t.danger, width: 58, textAlign: 'right' }}>{s.present ? 'present' : 'absent'}</Txt>
            </View>
          ))}
        </Sticker>
      </ScrollView>
    </Paper>
  );
}
