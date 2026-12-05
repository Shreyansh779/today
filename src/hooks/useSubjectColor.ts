import { peek } from '../api/cache';
import { svc } from '../api/services';
import type { AttendanceSummary } from '../api/types';

import { matchCourse } from '../store/marks';
import { pastel, type ColorKey } from '../theme';
import { useAsync } from './useAsync';

const COLORS = Object.keys(pastel) as ColorKey[];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Subject name -> its colour. Subjects are coloured in alphabetical order from the
 *  attendance list, so the same subject has the same colour on every screen. */
export function useSubjectColor(): (name: string) => ColorKey {
  const { data } = useAsync(() => svc.attendance(), [], peek<AttendanceSummary>('attendance')?.data ?? null);
  const names = (data?.courses ?? []).map((c) => c.courseName).sort();
  return (name: string) => {
    const m = matchCourse(data?.courses ?? [], name);
    const i = m ? names.indexOf(m.courseName) : -1;
    return COLORS[(i >= 0 ? i : hash(name)) % COLORS.length];
  };
}
