import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Press } from '../components/Press';
import { Hand, Paper, Sticker } from '../components/Sticker';
import { Txt as Text } from '../components/Txt';
import { useAuth } from '../store/auth';
import { font, radius, tileInk, useTheme } from '../theme';

export default function Login() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    if (!userId || !password) return Alert.alert('Missing details', 'Enter your UPES email and password.');
    setLoading(true);
    try {
      await signIn(userId, password);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Could not sign in', e?.message ?? 'Please check your UPES email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingTop: insets.top + 24, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Sticker id="lg-logo" color="sage" tilt={-4} style={{ alignSelf: 'flex-start', marginBottom: 6 }}>
            <Text style={{ fontSize: 76, lineHeight: 72, fontWeight: '800', letterSpacing: -4, color: t.on.sage }}>today!</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: t.on.sage, marginTop: 2 }}>your day, stuck in one place</Text>
          </Sticker>
          <Hand size={28} rotate={-8} style={{ alignSelf: 'flex-end', marginRight: 12, marginBottom: 8 }}>
            hi there!
          </Hand>

          <Sticker id="lg-card" color="paper" tilt={1.5} index={1} fixed>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', letterSpacing: 0.6, color: t.textMuted }}>STUDENT ID CARD</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: t.textMuted }}>sign in with UPES email</Text>
          </View>

          <Field
            icon="person-outline"
            placeholder="UPES email"
            value={userId}
            onChangeText={setUserId}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            autoComplete="username"
            importantForAutofill="yes"
          />
          <View style={{ height: 12 }} />
          <Field
            icon="lock-closed-outline"
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!show}
            textContentType="password"
            autoComplete="current-password"
            importantForAutofill="yes"
            right={
              <Press onPress={() => setShow((v) => !v)} accessibilityLabel={show ? 'Hide password' : 'Show password'} hitSlop={10}>
                <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={t.textMuted} />
              </Press>
            }
          />

          <View style={{ height: 18 }} />
          <Button label="stick it!" icon="arrow-forward" onPress={onLogin} loading={loading} />
          </Sticker>

          <Text style={{ color: t.textFaint, fontSize: 12, textAlign: 'center', marginTop: 22 }}>
            Unofficial student client · myupes-beta.upes.ac.in
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Paper>
  );
}

function Field({ icon, right, ...props }: React.ComponentProps<typeof TextInput> & { icon: keyof typeof Ionicons.glyphMap; right?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, borderRadius: radius.md, paddingHorizontal: 14, backgroundColor: t.mode === 'dark' ? '#2A2A27' : '#F3F2EC', borderWidth: 2, borderColor: t.mode === 'dark' ? '#3A3A37' : tileInk }}>
      <Ionicons name={icon} size={20} color={t.textMuted} />
      <TextInput placeholderTextColor={t.textFaint} style={{ flex: 1, color: t.text, fontSize: 16, fontFamily: font[600] }} {...props} />
      {right}
    </View>
  );
}
