import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { badges, type Badge } from '../api/badges';
import { peek } from '../api/cache';
import { beQuiet } from '../api/diag';
import { clearCache, isoDate, svc } from '../api/services';
import type { AttendanceSummary, StudentInfo } from '../api/types';
import { Back } from '../components/Back';
import { Hand, Paper, Sticker } from '../components/Sticker';
import { PillButton, statusOf } from '../components/Tile';
import { Txt } from '../components/Txt';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../store/auth';
import { useMarks, withMarks } from '../store/marks';
import { setPrefs, usePrefs } from '../store/prefs';
import { packs, tileInk, useTheme, type PackPref } from '../theme';
import { haptic } from '../theme/haptics';

const ago = (at?: number) => {
  if (!at) return 'never';
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const PACKS: { id: PackPref; name: string }[] = [
  { id: 'auto', name: 'auto' },
  { id: 'classic', name: 'classic' },
  { id: 'pastel', name: 'pastel' },
  { id: 'neon', name: 'neon' },
];

/** "me": who you are, sticker packs, your sticker book, data and sign out. */
export default function Settings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const prefs = usePrefs();
  const { marks } = useMarks();
  const { data: s } = useAsync(() => svc.profile(), [], peek<StudentInfo>('profile')?.data ?? null);
  const att = peek<AttendanceSummary>('attendance');
  const [, bump] = useState(0);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const courses = (att?.data.courses ?? []).map((c) => withMarks(c, marks));
  const below = courses.filter((c) => statusOf(c.present, c.total) === 'below').length;
  const edge = courses.filter((c) => statusOf(c.present, c.total) === 'edge').length;
  const initials = (s?.name ?? '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const book = badges(courses, isoDate(new Date()));
  const fresh = book.filter((b) => b.earned && !prefs.seenBadges.includes(b.id)).map((b) => b.id);

  // Seen once you've opened the book; the "new!" tag stays for this visit.
  const [shownNew] = useState(fresh);
  useEffect(() => {
    if (fresh.length) setPrefs((p) => ({ seenBadges: [...p.seenBadges, ...fresh] }));
  }, [fresh.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshNow = async () => {
    setBusy(true);
    beQuiet(0);
    clearCache();
    await Promise.all([svc.attendance(true), svc.profile()]);
    setBusy(false);
    bump((n) => n + 1);
  };

  const onSignOut = () =>
    Alert.alert('Sign out?', 'Your saved login and cached data will be removed from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/login');
        },
      },
    ]);

  return (
    <Paper style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 40, gap: 18 }}>
        <Back label="Back to today" />
        <Txt accessibilityRole="header" style={{ fontSize: 64, lineHeight: 62, fontWeight: '800', letterSpacing: -3.5, color: t.text }}>
          me
        </Txt>

        {/* student ID sticker */}
        <Sticker id="me-id" color="sky" tilt={-2}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: t.edge, alignItems: 'center', justifyContent: 'center' }}>
              <Txt style={{ fontSize: 22, fontWeight: '800', color: tileInk }}>{initials || '?'}</Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 20, lineHeight: 22, fontWeight: '800', color: t.on.sky }}>{s?.name || '—'}</Txt>
              <Txt style={{ fontSize: 13, fontWeight: '600', color: t.on.sky, opacity: 0.85, marginTop: 2 }}>{[s?.program, s?.campus].filter(Boolean).join(' · ')}</Txt>
            </View>
          </View>
          <View style={{ marginTop: 12, gap: 2 }}>
            {s?.enrollmentNo ? <Txt style={{ fontSize: 13, fontWeight: '600', color: t.on.sky, opacity: 0.85 }}>ID {s.enrollmentNo}</Txt> : null}
            {s?.email ? <Txt style={{ fontSize: 13, fontWeight: '600', color: t.on.sky, opacity: 0.85 }}>{s.email}</Txt> : null}
          </View>
        </Sticker>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Stat id="st-n" n={courses.length} label="subjects" color="mint" tilt={-3} />
          <Stat id="st-e" n={edge} label="can't miss" color="butter" tilt={2} />
          <Stat id="st-b" n={below} label="below 75%" color="rose" tilt={-1} />
        </View>

        {/* sticker packs */}
        <View>
          <Txt style={{ fontSize: 26, fontWeight: '800', letterSpacing: -1, color: t.text }}>sticker pack</Txt>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }} accessibilityRole="radiogroup">
            {PACKS.map((p) => {
              const on = prefs.pack === p.id;
              const sample = p.id === 'auto' ? null : packs[p.id];
              return (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    haptic.select();
                    setPrefs({ pack: p.id });
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${p.name} sticker pack`}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    paddingVertical: 10,
                    borderRadius: 18,
                    borderWidth: 3,
                    borderColor: on ? t.text : t.edge,
                    backgroundColor: sample?.bg ?? t.paper,
                    transform: [{ rotate: on ? '-3deg' : '0deg' }, { scale: on ? 1.05 : 1 }],
                    boxShadow: `0px 6px 12px -6px ${t.shadow}`,
                  }}>
                  <View style={{ flexDirection: 'row', gap: 2 }}>
                    {(sample ? [sample.colors.sage, sample.colors.rose, sample.colors.sky] : [packs.classic.colors.sage, packs.neon.bg, packs.neon.colors.sage]).map((c, i) => (
                      <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c, borderWidth: 1.5, borderColor: '#FFFFFF' }} />
                    ))}
                  </View>
                  <Txt style={{ fontSize: 13, fontWeight: '800', marginTop: 6, color: sample ? sample.text : t.text }}>{p.name}</Txt>
                </Pressable>
              );
            })}
          </View>
          {prefs.pack === 'auto' ? <Hand size={20} style={{ marginTop: 6 }}>classic by day, neon by night</Hand> : null}
        </View>

        {/* sticker book */}
        <View>
          <Txt style={{ fontSize: 26, fontWeight: '800', letterSpacing: -1, color: t.text }}>sticker book</Txt>
          <Txt style={{ fontSize: 13, fontWeight: '600', color: t.textMuted }}>
            {book.filter((b) => b.earned).length} of {book.length} earned, from your real attendance
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14, marginTop: 12 }}>
            {book.map((b, i) => (
              <BadgeSticker key={b.id} b={b} i={i} isNew={shownNew.includes(b.id)} onPress={() => (haptic.tap(), setHint(b.earned ? `${b.name}: ${b.hint}` : `locked: ${b.hint}`))} />
            ))}
          </View>
          {hint ? <Hand size={22} style={{ marginTop: 10 }}>{hint}</Hand> : null}
        </View>

        {/* data */}
        <Sticker id="me-data" color="paper" tilt={1}>
          <Txt style={{ fontSize: 12, fontWeight: '700', color: t.textMuted }}>data</Txt>
          <Txt style={{ fontSize: 17, fontWeight: '800', color: t.text, marginTop: 2 }}>updated {ago(att?.at)}</Txt>
          <Txt style={{ fontSize: 13, color: t.textMuted, marginTop: 2 }}>
            Saved on this phone, so the app still works when the UPES server is down. Refreshes every time you open the app.
          </Txt>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
            <PillButton filled label={busy ? 'refreshing…' : 'refresh now'} onPress={refreshNow} />
            {Object.keys(prefs.pos).length > 0 && <PillButton label="tidy up stickers" a11y="Put every moved sticker back" onPress={() => setPrefs({ pos: {} })} />}
          </View>
        </Sticker>

        <Pressable
          onPress={onSignOut}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          style={({ pressed }) => ({
            height: 56,
            borderRadius: 999,
            borderWidth: 3,
            borderColor: t.danger,
            borderStyle: 'dashed',
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: '-1deg' }, { scale: pressed ? 0.97 : 1 }],
          })}>
          <Txt style={{ color: t.danger, fontSize: 18, fontWeight: '800' }}>sign out</Txt>
        </Pressable>

        <Txt style={{ textAlign: 'center', color: t.textFaint, fontSize: 12 }}>today · build {process.env.EXPO_PUBLIC_BUILD_SHA ?? 'dev'} · unofficial client</Txt>
      </ScrollView>
    </Paper>
  );
}

function Stat({ id, n, label, color, tilt }: { id: string; n: number; label: string; color: 'mint' | 'butter' | 'rose'; tilt: number }) {
  const t = useTheme();
  return (
    <Sticker id={id} color={color} tilt={tilt} style={{ flex: 1 }} face={{ padding: 12 }}>
      <Txt style={{ fontSize: 34, lineHeight: 36, fontWeight: '800', letterSpacing: -1.5, color: t.on[color] }}>{n}</Txt>
      <Txt style={{ fontSize: 12, fontWeight: '700', color: t.on[color] }}>{label}</Txt>
    </Sticker>
  );
}

/** A round badge sticker; locked ones are a dashed "???" outline. */
function BadgeSticker({ b, i, isNew, onPress }: { b: Badge; i: number; isNew: boolean; onPress: () => void }) {
  const t = useTheme();
  const fills = [t.colors.sage, t.colors.rose, t.colors.butter, t.colors.lilac, t.colors.peach, t.colors.mint];
  const fill = fills[i % fills.length];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={b.earned ? `${b.name} badge, earned` : `Locked badge. ${b.hint}`} style={{ width: '31%', alignItems: 'center' }}>
      <View
        style={{
          width: 92,
          height: 92,
          borderRadius: 46,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ rotate: `${(i % 2 ? 6 : -6) + i}deg` }],
          ...(b.earned
            ? { backgroundColor: fill, borderWidth: 5, borderColor: t.edge, boxShadow: `0px 8px 16px -6px ${t.shadow}` }
            : { borderWidth: 3, borderStyle: 'dashed', borderColor: t.textFaint }),
        }}>
        <Txt style={{ fontSize: 30, fontWeight: '800', color: b.earned ? tileInk : t.textFaint }}>{b.earned ? b.icon : '???'}</Txt>
        {isNew && (
          <View style={{ position: 'absolute', top: -6, right: -10, backgroundColor: t.danger, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 2, borderColor: '#FFFFFF', transform: [{ rotate: '12deg' }] }}>
            <Txt style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>new!</Txt>
          </View>
        )}
      </View>
      <Txt style={{ fontSize: 12, fontWeight: '700', color: b.earned ? t.text : t.textFaint, marginTop: 6, textAlign: 'center' }} numberOfLines={2}>
        {b.earned ? b.name : '???'}
      </Txt>
    </Pressable>
  );
}
