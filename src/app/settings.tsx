import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { peek } from '../api/cache';
import { beQuiet } from '../api/diag';
import { clearCache, svc } from '../api/services';
import type { AttendanceSummary, StudentInfo } from '../api/types';
import { Back } from '../components/Back';
import { Paper, Sticker } from '../components/Sticker';
import { PillButton, statusOf } from '../components/Tile';
import { Txt } from '../components/Txt';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../store/auth';
import { useHiddenDeadlines } from '../store/hiddenDeadlines';
import { useMarks, withMarks } from '../store/marks';
import { setPrefs, usePrefs } from '../store/prefs';
import { tileInk, useTheme } from '../theme';

const ago = (at?: number) => {
  if (!at) return 'never';
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

/** "me": who you are, data and sign out. */
export default function Settings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const { hidden, unhideAll } = useHiddenDeadlines();
  const prefs = usePrefs();
  const { marks } = useMarks();
  const { data: s } = useAsync(() => svc.profile(), [], peek<StudentInfo>('profile')?.data ?? null);
  const att = peek<AttendanceSummary>('attendance');
  const [, bump] = useState(0);
  const [busy, setBusy] = useState(false);

  const courses = (att?.data.courses ?? []).map((c) => withMarks(c, marks));
  const below = courses.filter((c) => statusOf(c.present, c.total) === 'below').length;
  const edge = courses.filter((c) => statusOf(c.present, c.total) === 'edge').length;
  const initials = (s?.name ?? '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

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
            {hidden.size > 0 && <PillButton label={`bring back ${hidden.size} peeled note${hidden.size === 1 ? '' : 's'}`} a11y="Put every peeled deadline note back" onPress={unhideAll} />}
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

