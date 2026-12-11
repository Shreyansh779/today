// Unit tests for the app's pure logic. No device, no network.
// Run: npm test   (compiles the pure TS modules with tsc, then asserts)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = mkdtempSync(join(tmpdir(), 'today-test-'));
const PURE = ['src/api/text.ts', 'src/api/lmsStructure.ts', 'src/api/attendanceMath.ts', 'src/api/plan.ts', 'src/api/quips.ts', 'src/api/calendar.ts'];

// Compile only the pure modules (they import no native code). Call tsc directly
// through node — no shell, so it works everywhere including CI.
execFileSync(
  process.execPath,
  [join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), ...PURE, '--outDir', OUT, '--module', 'esnext', '--target', 'es2020', '--moduleResolution', 'bundler', '--skipLibCheck', '--ignoreConfig'],
  { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] },
);
// tsc may emit into OUT or OUT/api depending on the inferred root; find it.
import { existsSync } from 'node:fs';
const base = existsSync(join(OUT, 'text.js')) ? OUT : join(OUT, 'api');
// tsc writes extensionless imports; Node ESM needs the .js suffix.
for (const f of ['lmsStructure.js', 'plan.js']) {
  const p = join(base, f);
  writeFileSync(p, readFileSync(p, 'utf8').replace(/from '(\.\/[^']+)'/g, "from '$1.js'"));
}
const load = (name) => import(pathToFileURL(join(base, name)).href);

let pass = 0,
  fail = 0;
const ok = (c, m) => (c ? pass++ : (fail++, console.log('FAIL:', m)));

const { cleanName, htmlToText, firstLink, tokenFileUrl, localFileName } = await load('text.js');
const { buildFromState, buildSections, allModules, mapModule } = await load('lmsStructure.js');
const { budget, pct, foldMarks } = await load('attendanceMath.js');
const { reminders, bunk } = await load('plan.js');
const { pick, daysBetween, dayOff, dayDone, nothingDue, freeDay } = await load('quips.js');
const { weeksFrom, monthGrid } = await load('calendar.js');

// --- hand marks folded into attendance ---
{
  const c = { courseName: 'Data Structures', present: 6, total: 8, percent: 75, sessions: [{ date: '2026-11-28', time: '09:00' }] };
  const m = {
    '2026-11-30|09:00|Data Structures': true, // not in register yet -> counts
    '2026-12-01|10:00|data-structures': false, // name match ignores case/punctuation
    '2026-11-30|11:00|Operating Systems': true, // other subject -> ignored
    '2026-11-27|09:00|Data Structures': true, // register has moved past this day -> ignored
    '2026-11-28|09:00|Data Structures': true, // register already has this class -> ignored
  };
  const f = foldMarks(c, m);
  ok(f.present === 7 && f.total === 10 && f.percent === 70, `foldMarks counts (${f.present}/${f.total} ${f.percent}%)`);
  ok(foldMarks(c, {}) .total === 8 && c.total === 8, 'foldMarks no marks, no mutation');
}

// --- attendance maths: brute-force every present/total up to 150 classes ---
let mismatches = 0;
for (let t = 1; t <= 150; t++)
  for (let a = 0; a <= t; a++) {
    const b = budget(a, t);
    if (b.safe) {
      if (a * 100 < 75 * (t + b.n)) mismatches++; // claims you can miss b.n but you can't
      if (a * 100 >= 75 * (t + b.n + 1)) mismatches++; // could miss one more
    } else {
      if ((a + b.n) * 100 < 75 * (t + b.n)) mismatches++; // b.n in a row still not 75%
      if (b.n > 0 && (a + b.n - 1) * 100 >= 75 * (t + b.n - 1)) mismatches++; // one fewer already enough
    }
  }
ok(mismatches === 0, `budget brute-force (${mismatches} mismatches)`);
ok(pct(74, 99) === 74 && pct(3, 4) === 75 && pct(0, 0) === 0, 'pct rounds down');

// --- text ---
ok(cleanName('Ethical Hacking &amp; Penetration Testing_Sem5') === 'Ethical Hacking & Penetration Testing', 'cleanName amp+sem');
ok(htmlToText('<p>Submit</p><ul><li>One</li></ul>').includes('• One'), 'htmlToText bullets');
ok(firstLink('<a href="https://x/y">j</a>') === 'https://x/y', 'firstLink');
ok(firstLink('nope') === null, 'firstLink none');
const tu = tokenFileUrl('https://lms.upes.ac.in/pluginfile.php/1/a.pptx', 'TK');
ok(tu.includes('/webservice/pluginfile.php/') && tu.includes('token=TK'), 'tokenFileUrl rewrite');
ok(!tokenFileUrl('https://x/webservice/pluginfile.php/1/a.pdf', 'TK').includes('/webservice/webservice/'), 'tokenFileUrl no double');
ok(localFileName('https://x/a.pptx', 'Lec.pptx').endsWith('.pptx'), 'localFileName keeps ext');

// --- course tree from get_state ---
const state = {
  course: { sectionlist: [5, 10, 20, 40] },
  section: [
    { id: 5, title: 'General', visible: true, parentsectionid: null, cmlist: [500] },
    { id: 10, title: 'Dr. X (B-7)', visible: true, parentsectionid: null, cmlist: [100, 101] },
    { id: 20, title: 'Unit-1', visible: true, parentsectionid: 10, cmlist: [30] },
    { id: 40, title: 'Unit-2', visible: true, parentsectionid: 10, cmlist: [600] }, // only a hidden cm
  ],
  cm: [
    { id: 500, name: 'Link', modname: 'url', uservisible: true },
    { id: 100, name: 'Unit-1', modname: 'subsection', uservisible: true },
    { id: 101, name: 'Books', modname: 'resource', uservisible: true },
    { id: 30, name: 'Lecture-1', modname: 'resource', uservisible: true },
    { id: 600, name: 'Hidden', modname: 'resource', uservisible: false },
  ],
};
const contents = [
  { id: 5, modules: [{ id: 500, modname: 'url', name: 'Link', contents: [{ type: 'url', fileurl: 'https://a.b' }] }] },
  { id: 10, modules: [{ id: 101, modname: 'resource', name: 'Books', contents: [{ type: 'file', filename: 'b.pdf', fileurl: 'https://lms/pluginfile.php/x/b.pdf' }] }] },
  { id: 20, component: 'mod_subsection', modules: [{ id: 30, modname: 'resource', name: 'Lecture-1', contents: [{ type: 'file', filename: 'l1.pptx', fileurl: 'https://lms/pluginfile.php/x/l1.pptx' }] }] },
];
const secs = buildFromState(state, contents);
ok(secs && secs.map((s) => s.name).join(' | ') === 'General | Dr. X (B-7)', 'top sections in order');
const teacher = secs.find((s) => s.name.startsWith('Dr. X'));
ok(teacher.modules.some((m) => m.name === 'Books' && m.files.length === 1), 'teacher resource with file');
ok(teacher.subsections.find((s) => s.name === 'Unit-1').modules[0].name === 'Lecture-1', 'Unit-1 content pulled in');
const u2 = teacher.subsections.find((s) => s.name === 'Unit-2');
ok(u2 && u2.modules.length === 0 && u2.subsections.length === 0, 'Unit-2 kept but empty (hidden cm skipped)');
ok(allModules(secs).filter((m) => m.name === 'Lecture-1').length === 1, 'no duplicate activity');
ok(buildFromState({}, contents) === null, 'empty state -> null (fallback)');
ok(mapModule({ id: 1, modname: 'url', name: 'U', contents: [{ type: 'url', fileurl: 'https://z' }] }).link === 'https://z', 'mapModule url link');
ok(Array.isArray(buildSections(contents)), 'buildSections fallback returns a list');


// --- reminders ---
{
  const now = new Date('2026-12-07T09:00:00').getTime();
  const slots = [
    { date: '2026-12-07', start: '08:00', courseName: 'Old' },
    { date: '2026-12-07', start: '11:00', courseName: 'Operating Systems', room: '11-204', faculty: 'Dr. Mehta' },
    { date: '2026-12-07', start: '14:00', courseName: 'Design Thinking', link: 'https://x' },
  ];
  const r = reminders(slots, [{ id: 7, title: 'Quiz 2', due: new Date('2026-12-08T23:59:00').getTime() }], now);
  ok(r.length === 4, 'past class skipped, 2 classes + 2 deadline reminders');
  ok(r[0].title === 'Operating Systems in 10 min' && r[0].body === 'room 11-204 · Dr. Mehta' && r[0].at === new Date('2026-12-07T10:50:00').getTime(), 'class reminder 10 min early');
  ok(r[1].body === 'online class', 'online class body');
  ok(r[2].title === 'Quiz 2 is due tomorrow' && r[3].title === 'Quiz 2 is due in 2 hours', 'deadline reminders in order');
  const many = Array.from({ length: 80 }, (_, i) => ({ date: '2026-12-09', start: `${String(8 + (i % 10)).padStart(2, '0')}:0${i % 6}`, courseName: 'X' + i }));
  ok(reminders(many, [], now).length === 60, 'capped at 60');
}

// --- bunk planner ---
{
  const courses = [{ courseName: 'OS', present: 30, total: 40 }, { courseName: 'Maths', present: 18, total: 20 }];
  const up = [
    { date: '2026-12-08', courseName: 'OS' }, { date: '2026-12-08', courseName: 'Maths' },
    { date: '2026-12-09', courseName: 'OS' }, { date: '2026-12-10', courseName: 'os' },
  ];
  const [os, m] = bunk(courses, up, ['2026-12-09']);
  ok(os.missed === 1 && os.after === pct(31, 42) && !os.ok, 'OS: skip 1, attend 1, drops below 75');
  ok(m.missed === 0 && m.after === pct(19, 21) && m.ok, 'Maths: attended class before the skip day');
  ok(bunk(courses, up, []).every((b) => b.after === b.now && b.missed === 0), 'no skip days, no change');
}

// --- empty-state lines ---
{
  ok(pick(['a', 'b', 'c'], '2026-12-07') === pick(['a', 'b', 'c'], '2026-12-07'), 'same day, same line');
  ok(new Set(['01', '02', '03', '04', '05', '06', '07', '08'].map((d) => freeDay(`2026-12-${d}`))).size > 1, 'lines rotate across days');
  ok(daysBetween('2026-12-06', '2026-12-09') === 3, 'days between');
  ok(dayOff('2026-12-06', { date: '2026-12-07', name: 'OS', time: '9' }).line.includes('OS at 9'), 'knows classes are back tomorrow');
  ok(/3 days|in 3 days|3 whole/.test(dayOff('2026-12-06', { date: '2026-12-09', name: 'OS', time: '9' }).line), 'counts days till classes');
  ok(typeof dayOff('2026-12-08', null).line === 'string' && typeof nothingDue('2026-12-08') === 'string', 'fallback lines');
  ok(typeof dayDone('2026-12-08', null) === 'string', 'day done line');
}

// --- date picker ---
{
  const sun = new Date(2026, 11, 20, 19, 13); // Sunday 20 Dec, evening
  ok(weeksFrom(sun, new Date(2026, 11, 14)) === 0, 'same week (Mon 14 from Sun 20)');
  ok(weeksFrom(sun, new Date(2026, 11, 21)) === 1, 'next Monday is next week');
  ok(weeksFrom(sun, new Date(2026, 10, 30)) === -2, 'two weeks back');
  ok(weeksFrom(sun, new Date(2027, 0, 6)) === 3, 'across the new year');
  const dec = monthGrid(2026, 11); // 1 Dec 2026 is a Tuesday
  ok(dec[0] === null && dec[1].getDate() === 1 && dec.length === 32, 'December grid: one pad, 31 days');
  ok(monthGrid(2027, 1).filter(Boolean).length === 28, 'February 2027 has 28 days');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
