import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, View } from 'react-native';
import { Back } from '../../components/Back';
import { Paper } from '../../components/Sticker';
import { Txt as Text } from '../../components/Txt';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { courseContents, courseGrades, openFile } from '../../api/lms';
import type { LmsModule, LmsSection } from '../../api/types';
import { Press } from '../../components/Press';
import { Tile, TileText } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { enter, layout } from '../../theme/motion';
import { tileInk, useTheme } from '../../theme';

const ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  assign: 'document-text-outline',
  quiz: 'help-circle-outline',
  resource: 'document-outline',
  folder: 'folder-outline',
  url: 'link-outline',
  page: 'reader-outline',
  forum: 'chatbubbles-outline',
};

export default function Course() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const fg = useForeground();
  const content = useAsync(() => courseContents(Number(id)), [id, fg]);
  const grades = useAsync(() => courseGrades(Number(id)), [id, fg]);
  const [busy, setBusy] = useState<number | null>(null); // module id currently downloading
  const sections = content.data ?? [];

  // A single file opens in the native viewer (with a spinner); a link opens out; else the activity screen.
  const open = async (m: LmsModule) => {
    if (m.files.length === 1 && (m.kind === 'resource' || m.kind === 'folder')) {
      setBusy(m.id);
      try {
        await openFile(m.files[0].url, m.files[0].name);
      } catch (e: any) {
        Alert.alert("Couldn't open file", e?.message ?? 'Try again.');
      } finally {
        setBusy(null);
      }
      return;
    }
    if (m.kind === 'url' && m.link) return Linking.openURL(m.link);
    router.push({ pathname: '/item/[cmid]', params: { cmid: String(m.id), courseId: id, title: m.name } });
  };

  return (
    <Paper style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 40 }}>
        <Back label="Back to LMS" />
        <Text style={{ fontSize: 34, lineHeight: 36, fontWeight: '800', color: t.text, letterSpacing: -1.5, marginTop: 14, marginBottom: 16 }} accessibilityRole="header">
          {name}
        </Text>

        {grades.data && grades.data.length > 0 && (
          <Animated.View entering={enter(0)}>
            <TileText style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginBottom: 8 }}>GRADES</TileText>
            <Tile style={{ paddingVertical: 4, marginBottom: 20 }}>
              {grades.data.map((g, i) => (
                <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.outline }}>
                  <TileText style={{ flex: 1, fontSize: 14, fontWeight: '700', paddingRight: 12 }}>{g.item}</TileText>
                  <TileText style={{ fontSize: 14, fontWeight: '800' }}>{g.grade}</TileText>
                </View>
              ))}
            </Tile>
          </Animated.View>
        )}

        <TileText style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginBottom: 8 }}>CONTENT</TileText>
        {content.loading && !content.data ? (
          <Tile>
            <TileText muted>Loading…</TileText>
          </Tile>
        ) : sections.length ? (
          sections.map((s, i) => <SectionCard key={s.id} s={s} index={i} busy={busy} onOpen={open} />)
        ) : (
          <Tile>
            <TileText style={{ fontSize: 15, fontWeight: '800' }}>No content</TileText>
            <TileText muted style={{ fontSize: 13, marginTop: 2 }}>This course has nothing posted yet.</TileText>
          </Tile>
        )}
      </ScrollView>
    </Paper>
  );
}

/** One teacher/top section: a single card holding its activities, with its Units as
 *  collapsible rows inside the same card — so every section looks the same. */
function SectionCard({ s, index, busy, onOpen }: { s: LmsSection; index: number; busy: number | null; onOpen: (m: LmsModule) => void }) {
  return (
    <Animated.View entering={enter(index + 1)} style={{ marginBottom: 16 }}>
      <TileText style={{ fontSize: 15, fontWeight: '900', marginBottom: 8 }}>{s.name}</TileText>
      <Tile style={{ paddingVertical: 4 }}>
        <Body s={s} depth={0} busy={busy} onOpen={onOpen} firstAt={{ v: true }} />
        {!s.modules.length && !s.subsections.length && <TileText muted style={{ fontSize: 13, paddingVertical: 10 }}>Nothing here yet.</TileText>}
      </Tile>
    </Animated.View>
  );
}

/** Rows + nested Unit groups, all inside the parent card. */
function Body({ s, depth, busy, onOpen, firstAt }: { s: LmsSection; depth: number; busy: number | null; onOpen: (m: LmsModule) => void; firstAt: { v: boolean } }) {
  return (
    <>
      {s.modules.map((m) => {
        const first = firstAt.v;
        firstAt.v = false;
        return <Row key={m.id} m={m} first={first} depth={depth} busy={busy === m.id} onOpen={onOpen} />;
      })}
      {s.subsections.map((sub) => {
        const first = firstAt.v;
        firstAt.v = false;
        return <Unit key={sub.id} s={sub} depth={depth} first={first} busy={busy} onOpen={onOpen} />;
      })}
    </>
  );
}

/** A collapsible Unit row inside the card. */
function Unit({ s, depth, first, busy, onOpen }: { s: LmsSection; depth: number; first: boolean; busy: number | null; onOpen: (m: LmsModule) => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const empty = s.modules.length === 0 && s.subsections.length === 0;
  const inner = { v: true };
  return (
    <Animated.View layout={layout}>
      <Press onPress={() => !empty && setOpen((v) => !v)} accessibilityRole="button" accessibilityLabel={`${s.name}${empty ? ', empty' : open ? ', collapse' : ', expand'}`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingLeft: depth * 16, borderTopWidth: first ? 0 : 1, borderTopColor: t.outline }}>
          <Ionicons name={empty ? 'remove-outline' : open ? 'chevron-down' : 'chevron-forward'} size={18} color={empty ? t.textFaint : t.text} />
          <TileText muted={empty} style={{ flex: 1, fontSize: 14, fontWeight: '800' }}>{s.name}</TileText>
        </View>
      </Press>
      {open && !empty && <Body s={s} depth={depth + 1} busy={busy} onOpen={onOpen} firstAt={inner} />}
    </Animated.View>
  );
}

function Row({ m, first, depth, busy, onOpen }: { m: LmsModule; first: boolean; depth: number; busy: boolean; onOpen: (m: LmsModule) => void }) {
  const t = useTheme();
  return (
    <Press onPress={() => onOpen(m)} accessibilityRole="button" accessibilityLabel={m.name}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: depth * 16, borderTopWidth: first ? 0 : 1, borderTopColor: t.outline }}>
        <Ionicons name={ICON[m.kind] ?? 'ellipse-outline'} size={20} color={t.text} />
        <TileText style={{ flex: 1, fontSize: 14, fontWeight: '700' }} numberOfLines={2}>{m.name || m.kind}</TileText>
        {busy ? <ActivityIndicator size="small" color={tileInk} /> : <Ionicons name={m.kind === 'url' ? 'open-outline' : 'chevron-forward'} size={18} color={t.textFaint} />}
      </View>
    </Press>
  );
}
