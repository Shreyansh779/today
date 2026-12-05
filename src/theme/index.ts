import { useColorScheme } from 'react-native';
import { usePrefs } from '../store/prefs';
import { packs, type AppTheme } from './tokens';

export * from './tokens';

/** The active sticker pack. "auto" follows the phone: classic by day, neon by night. */
export function useTheme(): AppTheme {
  const scheme = useColorScheme();
  const { pack } = usePrefs();
  return packs[pack === 'auto' ? (scheme === 'dark' ? 'neon' : 'classic') : pack];
}
