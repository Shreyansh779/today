import { router } from 'expo-router';
import { useTheme } from '../theme';
import { Press } from './Press';
import { Txt } from './Txt';

/** "← back" pill sticker at the top of pushed screens. */
export function Back({ label = 'Back' }: { label?: string }) {
  const t = useTheme();
  return (
    <Press
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      style={{
        alignSelf: 'flex-start',
        backgroundColor: t.paper,
        borderWidth: 3,
        borderColor: t.edge,
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 6,
        boxShadow: `0px 6px 12px -5px ${t.shadow}`,
        transform: [{ rotate: '-3deg' }],
      }}>
      <Txt style={{ fontSize: 15, fontWeight: '800', color: t.text }}>← back</Txt>
    </Press>
  );
}
