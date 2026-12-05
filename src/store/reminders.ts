import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { Reminder } from '../api/plan';

// Loaded lazily: expo-notifications throws at import when its native module isn't in the binary.
const N =
  Platform.OS !== 'web' && requireOptionalNativeModule('ExpoNotificationScheduler') != null
    ? (require('expo-notifications') as typeof import('expo-notifications'))
    : null;

N?.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

let last = '';

/**
 * Replaces every scheduled reminder with `list`. Asks for permission the first
 * time; if refused, does nothing. Never throws.
 */
export async function syncReminders(list: Reminder[]) {
  if (!N) return;
  const key = list.map((r) => r.id + r.at).join();
  if (key === last) return; // same plan as last time, skip the native round trip
  try {
    let { status, canAskAgain } = await N.getPermissionsAsync();
    if (status !== 'granted' && canAskAgain) ({ status } = await N.requestPermissionsAsync());
    if (status !== 'granted') return;
    await N.cancelAllScheduledNotificationsAsync();
    for (const r of list)
      await N.scheduleNotificationAsync({
        identifier: r.id,
        content: { title: r.title, body: r.body, sound: true },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: r.at },
      });
    last = key;
  } catch {
    /* a missed reminder must never break the app */
  }
}
