/** Reminder and bunk-planner maths (pure, so it can be unit-tested). */
import { norm, pct } from './attendanceMath';

type Slot = { date: string; start: string; courseName: string; room?: string; faculty?: string; link?: string };
type Due = { id: number; title: string; due: number };
export type Reminder = { id: string; at: number; title: string; body: string };

const at = (date: string, hm: string) => new Date(`${date}T${hm}:00`).getTime(); // local time
const MIN = 60_000;

/**
 * Local notifications to schedule: 10 min before each class, and a day and two
 * hours before each deadline. Only future ones, earliest first, capped at 60
 * (iOS keeps at most 64 pending).
 */
export function reminders(slots: Slot[], deadlines: Due[], now: number, name: (s: string) => string = (s) => s): Reminder[] {
  const out: Reminder[] = [];
  for (const s of slots) {
    const where = s.link ? 'online class' : s.room ? `room ${s.room}` : '';
    out.push({ id: `c-${s.date}-${s.start}-${s.courseName}`, at: at(s.date, s.start) - 10 * MIN, title: `${name(s.courseName)} in 10 min`, body: [where, s.faculty].filter(Boolean).join(' · ') || s.courseName });
  }
  for (const d of deadlines) {
    out.push({ id: `d-${d.id}-24h`, at: d.due - 24 * 60 * MIN, title: `${d.title} is due tomorrow`, body: 'still time. go go go' });
    out.push({ id: `d-${d.id}-2h`, at: d.due - 2 * 60 * MIN, title: `${d.title} is due in 2 hours`, body: 'submit it now!' });
  }
  return out.filter((r) => r.at > now).sort((a, b) => a.at - b.at).slice(0, 60);
}

type Course = { courseName: string; present: number; total: number };
export type BunkRow = { courseName: string; now: number; after: number; missed: number; ok: boolean };

/**
 * Attendance if you skip every class on the `skip` days and attend every other
 * class up to the last skipped day. `upcoming` are the classes still ahead.
 */
export function bunk(courses: Course[], upcoming: { date: string; courseName: string }[], skip: string[]): BunkRow[] {
  const last = skip.reduce((m, d) => (d > m ? d : m), '');
  return courses.map((c) => {
    const n = norm(c.courseName);
    const mine = upcoming.filter((u) => u.date <= last && norm(u.courseName) === n);
    const missed = mine.filter((u) => skip.includes(u.date)).length;
    const present = c.present + mine.length - missed;
    const total = c.total + mine.length;
    return { courseName: c.courseName, now: pct(c.present, c.total), after: pct(present, total), missed, ok: present * 100 >= 75 * total };
  });
}
