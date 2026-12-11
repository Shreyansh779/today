import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useShake } from '../hooks/useShake';
import { StaleToast } from '../components/Toast';
import { AuthProvider } from '../store/auth';
import { getPrefs, setPrefs } from '../store/prefs';
import { useTheme } from '../theme';
import { haptic } from '../theme/haptics';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const t = useTheme();
  // shake the phone on any screen: every dragged sticker springs back home
  useShake(() => {
    if (Object.keys(getPrefs().pos).length === 0) return;
    haptic.success();
    setPrefs({ pos: {} });
  });
  // Only the weights the app uses; requiring the package index would bundle all of them.
  const [loaded, error] = useFonts({
    'Bricolage-400': require('@expo-google-fonts/bricolage-grotesque/400Regular/BricolageGrotesque_400Regular.ttf'),
    'Bricolage-600': require('@expo-google-fonts/bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf'),
    'Bricolage-700': require('@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf'),
    'Bricolage-800': require('@expo-google-fonts/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf'),
    'Caveat-600': require('@expo-google-fonts/caveat/600SemiBold/Caveat_600SemiBold.ttf'),
    'Caveat-700': require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'),
  });
  const ready = loaded || !!error; // a font failure falls back to the system font, never a stuck splash
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <AuthProvider>
            <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
            <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: 'transparent' } }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="login" options={{ animation: 'fade' }} />
            </Stack>
            <StaleToast />
          </AuthProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
