/** Sticker-book badges, earned only from real attendance (pure, so it can be unit-tested). */

type Course = { courseName: string; present: number; total: number; sessions: { date: string; time: string; present: boolean }[] };
export type Badge = { id: string; icon: string; name: string; hint: string; earned: boolean };

/** `today` is yyyy-mm-dd; the perfect week looks at the 7 days before it. */
export function badges(courses: Course[], today: string): Badge[] {
  const all = courses.flatMap((c) => c.sessions.map((s) => ({ ...s, course: c.courseName }))).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  let run = 0;
  let best = 0;
  for (const s of all) best = Math.max(best, (run = s.present ? run + 1 : 0));
  const weekAgo = new Date(new Date(`${today}T00:00:00Z`).getTime() - 7 * 864e5).toISOString().slice(0, 10);
  const week = all.filter((s) => s.date >= weekAgo && s.date < today);
  const labs = courses.filter((c) => /\blab/i.test(c.courseName) && c.total > 0);
  const at = (c: Course) => (c.total ? (c.present * 100) / c.total : 0);

  return [
    { id: 'above75', icon: '★', name: 'all above 75', hint: 'every subject at 75% or more', earned: courses.length > 0 && courses.every((c) => at(c) >= 75) },
    { id: 'perfectWeek', icon: '7', name: 'perfect week', hint: 'attend every class for 7 days (at least 5)', earned: week.length >= 5 && week.every((s) => s.present) },
    { id: 'streak', icon: '🔥', name: 'on a roll', hint: '10 classes in a row, no misses', earned: best >= 10 },
    { id: 'never', icon: '♥', name: 'never missed', hint: 'one subject at 100% (5+ classes)', earned: courses.some((c) => c.total >= 5 && c.present === c.total) },
    { id: 'early', icon: '☀', name: 'survived the 9 AM', hint: 'attend a class that starts by 9:30', earned: all.some((s) => s.present && s.time <= '09:30') },
    { id: 'lab', icon: '⚗', name: 'lab rat', hint: 'every lab at 90% or more', earned: labs.length > 0 && labs.every((c) => at(c) >= 90) },
  ];
}
