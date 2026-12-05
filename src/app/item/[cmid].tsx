import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, View } from 'react-native';
import { Back } from '../../components/Back';
import { Paper } from '../../components/Sticker';
import { Txt as Text } from '../../components/Txt';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { moduleDetail, openFile } from '../../api/lms';
import { Press } from '../../components/Press';
import { PillButton, Tile, TileText } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { tileInk, useTheme } from '../../theme';

const KIND_LABEL: Record<string, string> = {
  assign: 'Assignment',
  quiz: 'Quiz',
  resource: 'File',
  folder: 'Folder',
  url: 'Link',
  page: 'Page',
  forum: 'Forum',
};

const dueLabel = (ms: number) => {
  const days = Math.round((ms - Date.now()) / 86400000);
  const d = new Date(ms);
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  if (days < 0) return `Was due ${date}`;
  if (days === 0) return `Due today, ${time}`;
  if (days === 1) return `Due tomorrow, ${time}`;
  return `Due ${date}, ${time}`;
};

/** One LMS activity, rendered natively from the API — no browser, no login wall. */
export default function Item() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { cmid, courseId, title } = useLocalSearchParams<{ cmid: string; courseId: string; title?: string }>();
  const { data, loading } = useAsync(() => moduleDetail(Number(courseId), Number(cmid)), [cmid]);

  return (
    <Paper style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 40 }}>
        <Back label="Back" />

        {data && <Text style={{ fontSize: 12, fontWeight: '800', color: t.textMuted, marginTop: 8 }}>{(KIND_LABEL[data.kind] ?? data.kind).toUpperCase()}</Text>}
        <Text style={{ fontSize: 34, lineHeight: 36, fontWeight: '800', color: t.text, letterSpacing: -1.5, marginTop: 2, marginBottom: 16 }} accessibilityRole="header">
          {data?.name ?? title ?? 'Activity'}
        </Text>

        {loading && !data ? (
          <Tile>
            <TileText muted>Loading…</TileText>
          </Tile>
        ) : !data ? (
          <Tile>
            <TileText>Couldn't load this activity.</TileText>
          </Tile>
        ) : (
          <View style={{ gap: 12 }}>
            {data.status && (
              <Tile color={data.status === 'Submitted' ? 'mint' : 'butter'}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <TileText on="mint" style={{ fontSize: 15, fontWeight: '800' }}>{data.status}</TileText>
                  {data.grade != null && <TileText on="mint" style={{ fontSize: 15, fontWeight: '900' }}>Grade: {data.grade}</TileText>}
                </View>
              </Tile>
            )}

            {data.due != null && (
              <Tile color={data.due - Date.now() < 2 * 86400000 ? 'rose' : 'sky'}>
                <TileText on="sky" style={{ fontSize: 16, fontWeight: '800' }}>{dueLabel(data.due)}</TileText>
              </Tile>
            )}

            {data.externalUrl && <PillButton filled label="Open link ↗" onPress={() => Linking.openURL(data.externalUrl!)} />}

            {data.intro ? (
              <Tile>
                <TileText style={{ fontSize: 15, lineHeight: 22 }}>{data.intro}</TileText>
              </Tile>
            ) : null}

            <FileList title={data.kind === 'assign' ? 'INSTRUCTION DOCS' : 'FILES'} files={data.files} />
            <FileList title="YOUR SUBMISSION" files={data.submitted} />

            {!data.intro && !data.files.length && !data.submitted.length && !data.externalUrl && !data.status && (
              <Tile>
                <TileText muted style={{ fontSize: 14 }}>
                  {data.kind === 'quiz'
                    ? 'Open this quiz on the UPES LMS website to attempt it.'
                    : data.kind === 'assign'
                      ? 'No description — submit this on the UPES LMS website.'
                      : 'Nothing to show for this activity.'}
                </TileText>
              </Tile>
            )}
          </View>
        )}
      </ScrollView>
    </Paper>
  );
}

function FileList({ title, files }: { title: string; files: { name: string; url: string }[] }) {
  const t = useTheme();
  const [busy, setBusy] = useState(-1);
  if (!files.length) return null;
  const open = async (f: { name: string; url: string }, i: number) => {
    setBusy(i);
    try {
      await openFile(f.url, f.name);
    } catch (e: any) {
      Alert.alert("Couldn't open file", e?.message ?? 'Try again.');
    } finally {
      setBusy(-1);
    }
  };
  return (
    <>
      <TileText style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginTop: 8 }}>{title}</TileText>
      <Tile style={{ paddingVertical: 4 }}>
        {files.map((f, i) => (
          <Press key={i} onPress={() => open(f, i)} accessibilityRole="button" accessibilityLabel={`Open ${f.name}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: t.outline }}>
              <Ionicons name="document-outline" size={20} color={t.text} />
              <TileText style={{ flex: 1, fontSize: 14, fontWeight: '700' }} numberOfLines={2}>{f.name}</TileText>
              {busy === i ? <ActivityIndicator size="small" color={tileInk} /> : <Ionicons name="eye-outline" size={18} color={t.textFaint} />}
            </View>
          </Press>
        ))}
      </Tile>
    </>
  );
}
