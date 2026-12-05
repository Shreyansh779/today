import { requireOptionalNativeModule } from 'expo';
import * as H from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * The app's haptic vocabulary, and the only place that touches expo-haptics.
 * Rules that keep it from ever taking the app down:
 * - JS thread only. From a gesture worklet, call through runOnJS.
 * - No-op on web, and when the native module isn't in the binary (a JS bundle
 *   swapped into an older build), instead of throwing.
 * - Fire and forget: every promise rejection is swallowed.
 */
const ok = Platform.OS !== 'web' && requireOptionalNativeModule('ExpoHaptics') != null;
const run = (f: () => Promise<void>) => {
  if (!ok) return;
  try {
    f().catch(() => {});
  } catch {
    /* never let feedback break a tap */
  }
};

export const haptic = {
  /** Tab switch, picking an option. */
  select: () => run(() => H.selectionAsync()),
  /** Flip, undo, small confirmations. */
  tap: () => run(() => H.impactAsync(H.ImpactFeedbackStyle.Light)),
  /** A sticker lifts off the page to be dragged. */
  lift: () => run(() => H.impactAsync(H.ImpactFeedbackStyle.Medium)),
  /** A sticker is pressed back down. */
  drop: () => run(() => H.impactAsync(H.ImpactFeedbackStyle.Soft)),
  /** Stamp: ATTENDED! / note peeled off. */
  success: () => run(() => H.notificationAsync(H.NotificationFeedbackType.Success)),
  /** Stamp: SKIPPED. */
  warning: () => run(() => H.notificationAsync(H.NotificationFeedbackType.Warning)),
};
