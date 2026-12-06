import { requireOptionalNativeModule } from 'expo';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

// Loaded lazily: expo-sensors throws at import when its native module isn't in the binary.
const Accelerometer =
  Platform.OS !== 'web' && requireOptionalNativeModule('ExponentAccelerometer') != null
    ? (require('expo-sensors') as typeof import('expo-sensors')).Accelerometer
    : null;

/** Calls `onShake` when the phone is shaken hard (over 2.3 g), at most once a second. */
export function useShake(onShake: () => void) {
  const cb = useRef(onShake);
  cb.current = onShake;
  useEffect(() => {
    if (!Accelerometer) return;
    let last = 0;
    Accelerometer.setUpdateInterval(100);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const now = Date.now();
      if (Math.hypot(x, y, z) > 2.3 && now - last > 1000) {
        last = now;
        cb.current();
      }
    });
    return () => sub.remove();
  }, []);
}
