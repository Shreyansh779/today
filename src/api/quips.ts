/** Lines for empty screens (pure, so it can be unit-tested). One pick per day, so they don't flicker. */

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
export const pick = <T>(list: T[], seed: string): T => list[Math.abs(hash(seed)) % list.length];

/** Whole days from `a` to `b` (both yyyy-mm-dd). */
export const daysBetween = (a: string, b: string) => Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 864e5);

type Next = { date: string; name: string; time: string } | null;

const HEADS = ['no classes today', 'day off!', 'free day!', 'nothing on today', 'zero classes!', 'today is yours', 'off duty', 'no lectures, no problem'];

const WEEKEND = [
  'weekend mode: on',
  'no 9 AM today. bliss.',
  'it’s the weekend. touch grass :)',
  'sleep in. you earned it',
  'brunch > lectures',
  'alarm? never heard of her',
  'do laundry. or don’t.',
  'professors are resting too',
  'weekend! guilt-free naps allowed',
  'go explore dehradun :)',
];

const WEEKDAY = [
  'sleep in :)',
  'the timetable is empty. suspicious.',
  'plan nothing. it’s allowed.',
  'hydrate & chill',
  'free day! do something fun',
  'a rare day off. use it well',
  'maggi and a movie?',
  'catch up on that assignment… or a nap',
  'no attendance to lose today',
  'call home today :)',
  'the campus can wait',
  'perfect day for a long walk',
];

const BREAK = (d: number) => [
  `${d} days till classes :)`,
  `${d} whole days off!`,
  `classes are back in ${d} days. enjoy`,
  `${d} days of freedom left`,
  `back in ${d} days. no rush`,
  `${d} sleeps till lectures`,
];

/** Today has no classes: a headline and a hand-written line that knows when classes are back. */
export function dayOff(today: string, next: Next): { head: string; line: string } {
  const head = pick(HEADS, today + 'h');
  const weekend = [0, 6].includes(new Date(`${today}T00:00:00`).getDay());
  const d = next ? daysBetween(today, next.date) : 0;
  if (next && d === 1) return { head, line: pick([`back tomorrow: ${next.name} at ${next.time}`, `tomorrow starts with ${next.name} at ${next.time}`, `rest up. ${next.name} at ${next.time} tomorrow`], today) };
  if (next && d > 1) return { head, line: pick(BREAK(d), today) };
  return { head, line: pick(weekend ? WEEKEND : WEEKDAY, today) };
}

/** Today's classes are over. */
export function dayDone(today: string, tomorrow: Next): string {
  const lines = [
    'all clear! go outside :)',
    'that’s a wrap :)',
    'classes: defeated',
    'done for today. nap time',
    'you survived today!',
    'lectures over. snacks now',
    'clocked out :)',
    'another day, another 75%',
    'go to the canteen, you earned it',
    'brain: closed for the day',
    'that’s all, folks',
    'free till tomorrow :)',
  ];
  if (tomorrow && daysBetween(today, tomorrow.date) === 1) lines.push(`done! tomorrow: ${tomorrow.name} at ${tomorrow.time}`, `see you at ${tomorrow.time} tomorrow`);
  return pick(lines, today);
}

/** LMS has nothing due. */
export const nothingDue = (today: string) =>
  pick(
    [
      'all clear! go outside :)',
      'inbox zero, but for LMS',
      'nothing due. suspicious, but ok',
      'free as a bird :)',
      'no deadlines. go touch grass',
      'zero assignments. frame this moment',
      'the LMS is quiet. too quiet.',
      'no submissions pending. legend.',
      'nothing to submit. treat yourself',
      'deadlines: 0. you: 1',
      'enjoy it before the next quiz drops',
      'all caught up :)',
    ],
    today,
  );

/** An empty day in the week view (seeded by that day, so each day keeps its own line). */
export const freeDay = (date: string) =>
  pick(
    [
      'no classes. free day :)',
      'empty page. enjoy it',
      'nothing here. sleep in?',
      'a whole day, all yours',
      'free day! doodle something',
      'blank page, big plans',
      'no lectures scheduled',
      'rest day :)',
      'this page is suspiciously empty',
      'a day off. plan something fun',
    ],
    date,
  );
