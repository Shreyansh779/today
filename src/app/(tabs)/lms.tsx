import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { peek } from '../../api/cache';
import { svc } from '../../api/services';
import type { LmsCourse, LmsDeadline } from '../../api/types';
import { Deadline } from '../../components/Deadline';
import { Page } from '../../components/Page';
import { UndoToast } from '../../components/Peel';
import { Hand, inkOf, Sticker, TapeBar } from '../../components/Sticker';
import { Txt } from '../../components/Txt';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { useHiddenDeadlines } from '../../store/hiddenDeadlines';
import { useTheme } from '../../theme';

export default function Lms() {
  const t = useTheme();
  const fg = useForeground();
  const dl = useAsync(() => svc.lmsDeadlines(), [fg], peek<LmsDeadline[]>('lms:deadlines')?.data ?? null);
  const co = useAsync(() => svc.lmsCourses(), [fg], peek<LmsCourse[]>('lms:courses')?.data ?? null);
  const subjectColor = useSubjectColor();
  const { hidden, hide, unhide } = useHiddenDeadlines();
  const [peeled, setPeeled] = useState<number | null>(null);
  const clearPeeled = useCallback(() => setPeeled(null), []);

  const deadlines = (dl.data ?? []).filter((d) => !hidden.has(d.id)).slice(0, 10);

  return (
    <View style={{ flex: 1 }}>
      <Page
        eyebrow="moodle coursework"
        title="lms"
        refreshing={dl.refreshing || co.refreshing}
        onRefresh={() => {
          dl.refresh();
          co.refresh();
        }}>
        {dl.loading && !dl.data ? (
          <Hand size={26}>checking what&apos;s due…</Hand>
        ) : deadlines.length ? (
          <View style={{ gap: 16 }}>
            <Hand rotate={-2}>peel the corner to hide it ↘</Hand>
            {deadlines.map((d, i) => (
              <Deadline
                key={d.id}
                d={d}
                index={i}
                color={d.due - Date.now() < 2 * 864e5 ? t.colors.rose : t.colors.butter}
                onPeel={() => {
                  hide(d.id);
                  setPeeled(d.id);
                }}
              />
            ))}
          </View>
        ) : (
          <Sticker id="lms-none" color="mint" tilt={-2}>
            <Txt style={{ fontSize: 28, fontWeight: '800', letterSpacing: -1, color: t.on.mint }}>nothing due</Txt>
            <Txt hand style={{ fontSize: 24, color: t.on.mint }}>all clear! go outside :)</Txt>
          </Sticker>
        )}

        <Txt accessibilityRole="header" style={{ fontSize: 30, fontWeight: '800', letterSpacing: -1.2, color: t.text, marginTop: 32, marginBottom: 12 }}>
          my courses
        </Txt>
        {co.loading && !co.data ? (
          <Hand>loading courses…</Hand>
        ) : (
          <View style={{ gap: 14 }}>
            {(co.data ?? []).map((c, i) => {
              const color = subjectColor(c.name);
              const ink = inkOf(t, color);
              return (
                <Sticker
                  key={c.id}
                  id={`c-${c.id}`}
                  index={i}
                  color={color}
                  label={c.name}
                  onPress={() => router.push({ pathname: '/course/[id]', params: { id: String(c.id), name: c.name } })}>
                  <Txt style={{ fontSize: 17, lineHeight: 20, fontWeight: '800', color: ink }}>{c.name}</Txt>
                  {c.progress !== null ? (
                    <View style={{ marginTop: 10, gap: 4 }}>
                      <TapeBar value={c.progress} color={t.edge} />
                      <Txt style={{ fontSize: 12, fontWeight: '700', color: ink, opacity: 0.8 }}>{Math.round(c.progress)}% done</Txt>
                    </View>
                  ) : null}
                </Sticker>
              );
            })}
          </View>
        )}
      </Page>
      {peeled !== null && (
        <UndoToast
          text="note peeled off"
          onUndo={() => {
            unhide(peeled);
            setPeeled(null);
          }}
          onDone={clearPeeled}
        />
      )}
    </View>
  );
}
