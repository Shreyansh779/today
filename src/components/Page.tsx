import { useSyncExternalStore } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { beQuiet, getFailures, subscribeFailures } from '../api/diag';
import { useTheme } from '../theme';
import { Press } from './Press';
import { Hand, Paper, Tape } from './Sticker';
import { Tile, TileText } from './Tile';
import { Txt as Text } from './Txt';

/**
 * A tab screen on dotted paper: taped eyebrow, huge lowercase title, an optional
 * scribbled note, pull to refresh, failures shown inline.
 * The scroll view starts BELOW the safe area, so the refresh spinner sits under
 * the Dynamic Island instead of behind it.
 */
export function Page({
  eyebrow,
  onEyebrow,
  title,
  note,
  right,
  refreshing,
  onRefresh,
  children,
}: {
  eyebrow?: string;
  /** Makes the eyebrow tape a button (with a ▾ hint). */
  onEyebrow?: () => void;
  title: string;
  note?: string;
  right?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: React.ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Paper style={{ paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            // A pull is deliberate, so a failure should be reported even right after a quiet reopen.
            <RefreshControl refreshing={!!refreshing} onRefresh={() => { beQuiet(0); onRefresh(); }} tintColor={t.text} />
          ) : undefined
        }>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 16 }}>
          <View style={{ flex: 1 }}>
            {eyebrow ? (
              <Press onPress={onEyebrow} disabled={!onEyebrow} accessibilityRole={onEyebrow ? 'button' : undefined} accessibilityHint={onEyebrow ? 'Opens a calendar' : undefined} hitSlop={8} style={{ alignSelf: 'flex-start', marginBottom: 4 }}>
                <Tape>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: t.text }}>{eyebrow}{onEyebrow ? '  ▾' : ''}</Text>
                </Tape>
              </Press>
            ) : null}
            <Text style={{ fontSize: 64, lineHeight: 62, fontWeight: '800', color: t.text, letterSpacing: -3.5, paddingTop: 6 }} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
              {title.toLowerCase()}
            </Text>
            {note ? <Hand style={{ alignSelf: 'flex-start', marginTop: 2, marginLeft: 4 }}>{note}</Hand> : null}
          </View>
          {right}
        </View>
        <Failures />
        {children}
      </ScrollView>
    </Paper>
  );
}

function Failures() {
  const failures = useSyncExternalStore(subscribeFailures, getFailures);
  if (!failures.length) return null;
  return (
    <Tile color="rose" style={{ marginBottom: 12 }}>
      <TileText on="rose" style={{ fontWeight: '800', fontSize: 14 }}>Couldn't load live data</TileText>
      {failures.map((f) => (
        <TileText key={f.what} on="rose" muted selectable style={{ fontSize: 12, marginTop: 3 }}>
          {f.what}: {f.message}
        </TileText>
      ))}
      <TileText on="rose" muted style={{ fontSize: 11, marginTop: 4 }}>Pull down to retry.</TileText>
    </Tile>
  );
}
