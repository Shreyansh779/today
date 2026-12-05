import { View } from 'react-native';
import { budget, norm, pct } from '../api/attendanceMath';
import type { AttendanceCourse, LmsDeadline } from '../api/types';
import { usePrefs } from '../store/prefs';
import { daysUntil } from './Deadline';
import { tileInk, useTheme } from '../theme';
import { Txt } from './Txt';

const SMALL = new Set(['of', 'and', 'the', 'for', 'to', 'in', 'a', '&', '-']);
/** "Design and Analysis of Algorithms" -> "DAA"; short names stay as they are. */
export const shortName = (name: string) =>
  name.length <= 16
    ? name
    : name
        .split(/\s+/)
        .filter((w) => w && !SMALL.has(w.toLowerCase()) && /[a-z]/i.test(w[0]))
        .map((w) => w[0].toUpperCase())
        .join('')
        .slice(0, 5);

/** The LMS deadline that belongs to a subject (names differ a little between portals). */
export const deadlineFor = (course: string, items: LmsDeadline[] | null | undefined) => {
  const n = norm(course);
  return (items ?? []).find((d) => {
    const m = norm(d.course);
    return n && m && (m.includes(n) || n.includes(m));
  });
};

const green = '#2BB673';

/**
 * Back of a class sticker: what skipping (or going) does to this subject,
 * the last few classes, the next deadline and your note.
 */
export function WhatIf({ course, deadline, compact }: { course: AttendanceCourse | null; deadline?: LmsDeadline; compact?: boolean }) {
  const t = useTheme();
  const note = usePrefs().notes[course?.courseName ?? ''];
  if (!course || !course.total)
    return <Txt style={{ fontSize: 14, fontWeight: '700', color: tileInk, marginTop: 4 }}>No attendance yet for this subject.</Txt>;
  const { present: p, total: n } = course;
  const now = pct(p, n);
  const skip = pct(p, n + 1);
  const go = pct(p + 1, n + 1);
  const safe = skip >= 75;
  const last = course.sessions.slice(0, compact ? 5 : 7).reverse();
  const days = deadline ? Math.max(0, daysUntil(deadline.due)) : 0;
  return (
    <View style={{ gap: 4 }}>
      <Txt style={{ fontSize: 12, fontWeight: '700', color: tileInk, opacity: 0.7 }}>if I skip this</Txt>
      <Txt style={{ fontSize: compact ? 24 : 30, lineHeight: compact ? 26 : 32, fontWeight: '800', letterSpacing: -1, color: safe ? tileInk : t.danger }}>
        {now}% → {skip}%
      </Txt>
      <Txt style={{ fontSize: 13, fontWeight: '800', color: safe ? tileInk : t.danger }}>{safe ? 'still safe' : 'below the line!'}</Txt>
      <Txt style={{ fontSize: 12, fontWeight: '700', color: tileInk, opacity: 0.7, marginTop: 2 }}>if I go: {go}%</Txt>
      {last.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }} accessibilityLabel={`Last ${last.length} classes: ${last.map((s) => (s.present ? 'present' : 'absent')).join(', ')}`}>
          {last.map((s, i) => (
            <View key={i} style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: s.present ? green : t.danger, alignItems: 'center', justifyContent: 'center' }}>
              <Txt style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>{s.present ? '✓' : '✕'}</Txt>
            </View>
          ))}
        </View>
      )}
      {!compact && deadline ? (
        <Txt style={{ fontSize: 12, fontWeight: '700', color: tileInk, marginTop: 2 }} numberOfLines={1}>
          due: {deadline.title}, {days === 0 ? 'today' : `in ${days} day${days > 1 ? 's' : ''}`}
        </Txt>
      ) : null}
      {!compact && note ? (
        <Txt hand style={{ fontSize: 22, color: tileInk, marginTop: 2 }} numberOfLines={2}>
          {note}
        </Txt>
      ) : null}
    </View>
  );
}

/** One line for a class sticker: how much room this subject has. */
export function skipLine(course: AttendanceCourse | null) {
  if (!course || !course.total) return null;
  const b = budget(course.present, course.total);
  if (!b.safe) return `attend ${b.n} in a row`;
  return b.n === 0 ? "can't skip this one" : `can skip ${b.n} more`;
}
