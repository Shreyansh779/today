import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { peek } from '../../api/cache';
import { isoDate, svc, ttKey } from '../../api/services';
import type { AttendanceCourse, AttendanceSummary, ClassSlot, LmsDeadline } from '../../api/types';
import { Page } from '../../components/Page';
import { Deadline } from '../../components/Deadline';
import { UndoToast } from '../../components/Peel';
import { Press } from '../../components/Press';
import { Hand, inkOf, RoundButton, Sticker, type Fill } from '../../components/Sticker';
import { PillButton, StatusBadge, statusOf, type Status } from '../../components/Tile';
import { Txt } from '../../components/Txt';
import { deadlineFor, shortName, skipLine, WhatIf } from '../../components/WhatIf';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { useHiddenDeadlines } from '../../store/hiddenDeadlines';
import { syncReminders } from '../../store/reminders';
import { reminders } from '../../api/plan';
import { dayDone, dayOff } from '../../api/quips';
import { markKey, matchCourse, useMarks, withMarks } from '../../store/marks';
import { tileInk, useTheme } from '../../theme';
import { haptic } from '../../theme/haptics';

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const span = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`);
const clock = (hhmm: string) => {
  const h = Number(hhmm.slice(0, 2));
  return `${h % 12 || 12}${hhmm.slice(3) === '00' ? '' : `:${hhmm.slice(3)}`}`;
};

export default function Today() {
  const t = useTheme();
  const now = new Date();
  const today = isoDate(now);
  const fg = useForeground(); // refetch every time the app is opened
  const tt = useAsync(() => svc.timetable(0), [fg], peek<ClassSlot[]>(ttKey(0))?.data ?? null);
  const att = useAsync((force) => svc.attendance(force), [fg], peek<AttendanceSummary>('attendance')?.data ?? null);
  const dl = useAsync(() => svc.lmsDeadlines(), [fg], peek<LmsDeadline[]>('lms:deadlines')?.data ?? null);
  const { hidden, hide, unhide } = useHiddenDeadlines();
  const [peeled, setPeeled] = useState<number | null>(null);
  const clearPeeled = useCallback(() => setPeeled(null), []);
  const subjectColor = useSubjectColor();
  const { marks, setMark } = useMarks();

  const todays = (tt.data ?? []).filter((c) => c.date === today).sort((a, b) => a.start.localeCompare(b.start));
  const nowHM = hm(now);
  const featured = todays.find((c) => c.start <= nowHM && nowHM < c.end) ?? todays.find((c) => c.start > nowHM) ?? null;
  const rest = todays.filter((c) => c !== featured);
  const later = rest.filter((c) => c.start > nowHM);

  const courseFor = (c: ClassSlot): AttendanceCourse | null => {
    const m = matchCourse(att.data?.courses ?? [], c.courseName);
    return m && withMarks(m, marks);
  };
  const cls = (c: ClassSlot) => {
    const course = courseFor(c);
    return {
      c,
      course,
      color: subjectColor(c.courseName) as Fill,
      status: (course ? statusOf(course.present, course.total) : 'ok') as Status,
      deadline: deadlineFor(c.courseName, dl.data),
      mark: marks[markKey(c)],
      onMark: (v: boolean | null) => {
        (v === null ? haptic.tap : v ? haptic.success : haptic.warning)();
        setMark(markKey(c), v);
      },
    };
  };

  // Margin scribbles: the tightest subject still to come, and the next long gap.
  const risky = [featured, ...later].find((c) => c && cls(c).status !== 'ok');
  const last = todays[todays.length - 1];
  const ahead = [...(tt.data ?? []), ...(peek<ClassSlot[]>(ttKey(1))?.data ?? [])].filter((c) => c.date > today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
  const next = ahead ? { date: ahead.date, name: shortName(ahead.courseName), time: clock(ahead.start) } : null;
  const off = dayOff(today, next);
  const allDone = !!last && nowHM >= last.end ? dayDone(today, next) : null;
  const freeTill = featured && featured.start > nowHM && toMin(featured.start) - toMin(nowHM) >= 60 ? `free till ${clock(featured.start)} :)` : null;

  const deadlines = (dl.data ?? []).filter((d) => !hidden.has(d.id)).slice(0, 3);

  // Reschedule reminders whenever the week or deadlines change (next week too, if cached). Peeled notes stay quiet.
  useEffect(() => {
    if (!tt.data && !dl.data) return;
    const slots = [...(tt.data ?? []), ...(peek<ClassSlot[]>(ttKey(1))?.data ?? [])];
    syncReminders(reminders(slots, (dl.data ?? []).filter((d) => !hidden.has(d.id)), Date.now(), shortName));
  }, [tt.data, dl.data, hidden]);

  return (
    <View style={{ flex: 1 }}>
      <Page
        title="today!"
        refreshing={tt.refreshing || att.refreshing}
        onRefresh={() => {
          tt.refresh();
          att.refresh();
        }}
        right={
          <View style={{ alignItems: 'flex-end', gap: 8, paddingBottom: 6 }}>
            <View style={{ backgroundColor: t.colors.rose, borderWidth: 3, borderColor: t.edge, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, transform: [{ rotate: '6deg' }] }}>
              <Txt style={{ fontSize: 14, fontWeight: '800', color: t.on.rose }}>{now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).toLowerCase()}</Txt>
            </View>
            <Press
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              hitSlop={8}
              style={{ backgroundColor: tileInk, borderWidth: 3, borderColor: t.edge, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, transform: [{ rotate: '-5deg' }] }}>
              <Txt style={{ fontSize: 14, fontWeight: '800', color: t.colors.sage }}>⚙ me</Txt>
            </Press>
          </View>
        }>
        {tt.loading ? (
          <Hand size={28}>loading your day…</Hand>
        ) : todays.length === 0 ? (
          <Sticker id="none" color="sage" tilt={-3}>
            <Txt style={{ fontSize: 34, lineHeight: 36, fontWeight: '800', letterSpacing: -1.2, color: t.on.sage }}>{off.head}</Txt>
            <Txt hand style={{ fontSize: 24, color: t.on.sage, marginTop: 4 }}>{off.line}</Txt>
          </Sticker>
        ) : (
          <View style={{ gap: 14 }}>
            {featured ? (
              <Featured {...cls(featured)} live={featured.start <= nowHM} now={now} />
            ) : (
              <Sticker id="done" color="grey" tilt={-2}>
                <Txt style={{ fontSize: 30, fontWeight: '800', letterSpacing: -1, color: t.text }}>done for today</Txt>
                <Txt style={{ fontSize: 14, fontWeight: '600', color: t.textMuted, marginTop: 2 }}>Mark the ones below if you haven&apos;t.</Txt>
              </Sticker>
            )}
            {risky ? <Hand style={{ marginLeft: 8 }}>don&apos;t skip {shortName(risky.courseName)}!</Hand> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
              {rest.map((c, i) => (
                <Small key={c.id} {...cls(c)} past={c.end <= nowHM} next={c === later[0] ? toMin(c.start) - toMin(nowHM) : null} index={i + 1} />
              ))}
            </View>
            {freeTill || allDone ? <Hand rotate={3} style={{ alignSelf: 'flex-end', marginRight: 10 }}>{freeTill ?? allDone}</Hand> : null}
          </View>
        )}

        {deadlines.length > 0 && (
          <View style={{ marginTop: 28, gap: 14 }}>
            <Hand size={26} rotate={-2}>due soon ↓</Hand>
            {deadlines.map((d, i) => (
              <Deadline key={d.id} d={d} index={i} color={t.colors.butter} onPeel={() => (hide(d.id), setPeeled(d.id))} />
            ))}
          </View>
        )}
      </Page>
      {peeled !== null && (
        <UndoToast
          text="note peeled off"
          onUndo={() => {
            unhide(peeled);
            setPeeled(null);
          }}
          onDone={clearPeeled}
        />
      )}
    </View>
  );
}

type ClassProps = {
  c: ClassSlot;
  course: AttendanceCourse | null;
  color: Fill;
  status: Status;
  deadline: LmsDeadline | undefined;
  mark: boolean | undefined;
  onMark: (v: boolean | null) => void;
};

/** The class happening now (or next): room is the biggest thing on the screen. */
function Featured({ c, course, color, status, deadline, mark, onMark, live, now }: ClassProps & { live: boolean; now: Date }) {
  const t = useTheme();
  const ink = inkOf(t, color);
  const mins = toMin(hm(now));
  const when = live ? `● now · ${span(toMin(c.end) - mins)} left` : `next · in ${span(toMin(c.start) - mins)}`;
  return (
    <Sticker
      id={`f-${c.id}`}
      color={color}
      tilt={-2.5}
      stamp={mark === undefined ? null : mark ? 'ATTENDED!' : 'SKIPPED'}
      label={`${c.courseName}, ${when}, room ${c.room ?? 'unknown'}`}
      back={<WhatIf course={course} deadline={deadline} />}>
      <Txt style={{ fontSize: 13, fontWeight: '700', color: ink, opacity: 0.8, paddingRight: 28 }}>
        {when} · {c.start}–{c.end}
      </Txt>
      {c.room ? <Txt style={{ fontSize: 76, lineHeight: 74, fontWeight: '800', letterSpacing: -4, color: ink, marginTop: 6 }} numberOfLines={1} adjustsFontSizeToFit>{c.room}</Txt> : null}
      <Txt style={{ fontSize: 20, lineHeight: 22, fontWeight: '800', letterSpacing: -0.4, color: ink, marginTop: 4 }}>{c.courseName}</Txt>
      <StatusBadge status={status} style={{ marginTop: 8 }} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, marginTop: 12 }}>
        <View style={{ flex: 1 }}>
          {c.faculty ? <Txt style={{ fontSize: 13, fontWeight: '600', color: ink, opacity: 0.85 }}>{c.faculty}</Txt> : null}
          {skipLine(course) ? <Txt style={{ fontSize: 13, fontWeight: '700', color: ink }}>{skipLine(course)}</Txt> : null}
        </View>
        {live ? (
          mark === undefined ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <RoundButton label="✓" a11y="Mark attended" filled onPress={() => onMark(true)} />
              <RoundButton label="✕" a11y="Mark skipped" onPress={() => onMark(false)} />
            </View>
          ) : (
            <PillButton small label="undo" a11y="Undo mark" onPress={() => onMark(null)} />
          )
        ) : null}
      </View>
      {c.link ? (
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <PillButton filled label="join online ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />
        </View>
      ) : null}
    </Sticker>
  );
}

/** Every other class today, as a half-width sticker. Past ones go grey and ask to be marked. */
function Small({ c, course, color, mark, onMark, past, next, index }: ClassProps & { past: boolean; next: number | null; index: number }) {
  const t = useTheme();
  const fill: Fill = past ? 'grey' : color;
  const ink = inkOf(t, fill);
  const top = past ? (mark === undefined ? `mark it? · ${c.start}` : mark ? '✓ attended' : '✕ skipped') : next !== null ? `in ${span(next)} · ${c.start}` : `later · ${c.start}`;
  return (
    <Sticker
      id={`s-${c.id}`}
      index={index}
      color={fill}
      style={{ width: '48%' }}
      face={{ padding: 14 }}
      stamp={past && mark !== undefined ? (mark ? 'ATTENDED!' : 'SKIPPED') : null}
      label={`${c.courseName} at ${c.start}`}
      back={<WhatIf course={course} compact />}>
      <Txt style={{ fontSize: 12, fontWeight: '700', color: ink, opacity: 0.8, paddingRight: 22 }}>{top}</Txt>
      {c.room ? <Txt style={{ fontSize: 34, lineHeight: 34, fontWeight: '800', letterSpacing: -1.6, color: ink, marginTop: 6 }} numberOfLines={1} adjustsFontSizeToFit>{c.room}</Txt> : null}
      <Txt style={{ fontSize: 13, lineHeight: 15, fontWeight: '700', color: ink, marginTop: 4 }} numberOfLines={2}>{c.courseName}</Txt>
      {c.faculty ? <Txt style={{ fontSize: 12, fontWeight: '600', color: ink, opacity: 0.8, marginTop: 3 }} numberOfLines={1}>{c.faculty}</Txt> : null}
      {past && mark === undefined ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <RoundButton label="✓" a11y={`Mark ${c.courseName} attended`} filled onPress={() => onMark(true)} />
          <RoundButton label="✕" a11y={`Mark ${c.courseName} skipped`} onPress={() => onMark(false)} />
        </View>
      ) : past ? (
        <Press onPress={() => onMark(null)} accessibilityRole="button" accessibilityLabel="Undo mark" hitSlop={8} style={{ marginTop: 8, alignSelf: 'flex-start' }}>
          <Txt style={{ fontSize: 13, fontWeight: '700', color: ink, textDecorationLine: 'underline' }}>undo</Txt>
        </Press>
      ) : c.link ? (
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          <PillButton small filled label="join ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />
        </View>
      ) : null}
    </Sticker>
  );
}
