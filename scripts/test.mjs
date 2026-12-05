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
const PURE = ['src/api/text.ts', 'src/api/lmsStructure.ts', 'src/api/attendanceMath.ts', 'src/api/badges.ts'];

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
for (const f of ['lmsStructure.js']) {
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
const { badges } = await load('badges.js');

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

// --- sticker-book badges ---
{
  const ses = (date, time, present) => ({ date, time, present });
  const lab = { courseName: 'OS Lab', present: 9, total: 10, sessions: [ses('2026-12-01', '09:00', true), ses('2026-12-02', '11:00', true)] };
  const th = { courseName: 'Maths', present: 5, total: 5, sessions: ['01', '02', '03', '04', '05'].map((d) => ses(`2026-12-${d}`, '14:00', true)) };
  const b = Object.fromEntries(badges([lab, th], '2026-12-06').map((x) => [x.id, x.earned]));
  ok(b.above75 && b.never && b.early && b.lab && b.perfectWeek, 'badges earned from real data');
  ok(!b.streak, 'streak needs 10 in a row (have 7)');
  const low = Object.fromEntries(badges([{ ...th, present: 3 }, { ...lab, present: 8 }], '2026-12-06').map((x) => [x.id, x.earned]));
  ok(!low.above75 && !low.lab && !low.never, 'badges locked when numbers drop');
  ok(badges([], '2026-12-06').every((x) => !x.earned), 'no data, no badges');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
