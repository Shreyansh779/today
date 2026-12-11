/** Calendar maths for the date picker (pure, so it can be unit-tested). Weeks start on Monday. */

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const mondayOf = (d: Date) => {
  const m = midnight(d);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
};

/** How many weeks `target` is from the week of `today` (0 = this week, -1 = last week). */
export const weeksFrom = (today: Date, target: Date) => Math.round((mondayOf(target).getTime() - mondayOf(today).getTime()) / (7 * 864e5));

/** The days of a month laid out Monday-first; null pads the first row. */
export function monthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const pad = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  return [...Array<null>(pad).fill(null), ...Array.from({ length: days }, (_, i) => new Date(year, month, i + 1))];
}
