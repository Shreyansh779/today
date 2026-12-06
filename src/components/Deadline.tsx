import { router } from 'expo-router';
import type { LmsDeadline } from '../api/types';
import { tileInk } from '../theme';
import { StickyNote } from './Peel';
import { Txt } from './Txt';

/** Calendar days from today to `ms` (tomorrow 23:59 is 1, not 2). */
export const daysUntil = (ms: number) => {
  const a = new Date();
  const b = new Date(ms);
  return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime() - new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime()) / 864e5);
};

/** A deadline as a sticky note; tap opens it, peel the corner to hide it. */
export function Deadline({ d, index, color, onPeel }: { d: LmsDeadline; index: number; color: string; onPeel: () => void }) {
  const days = daysUntil(d.due);
  const when = d.due < Date.now() ? 'overdue!' : days === 0 ? 'today!' : days === 1 ? 'tomorrow' : `in ${days} days`;
  const open = d.cmid > 0 && d.courseId > 0 ? () => router.push({ pathname: '/item/[cmid]', params: { cmid: String(d.cmid), courseId: String(d.courseId), title: d.title } }) : undefined;
  return (
    <StickyNote id={`dl-${d.id}`} index={index} color={color} onPress={open} onPeel={onPeel} label={`${d.title}, due ${when}`}>
      <Txt hand style={{ fontSize: 26, lineHeight: 26, color: tileInk }}>{when}</Txt>
      <Txt style={{ fontSize: 17, lineHeight: 20, fontWeight: '800', color: tileInk, marginTop: 4 }} numberOfLines={2}>{d.title}</Txt>
      <Txt style={{ fontSize: 13, fontWeight: '600', color: tileInk, opacity: 0.7, marginTop: 2 }} numberOfLines={1}>
        {d.kind} · {new Date(d.due).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} · {d.course}
      </Txt>
    </StickyNote>
  );
}
