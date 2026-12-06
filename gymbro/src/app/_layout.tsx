import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/constants/theme';
import { FrameCoverProvider } from '@/shell/frame-cover';
import { Shell } from '@/shell/shell';

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.line,
    primary: colors.accent,
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="light" />
      <FrameCoverProvider>
        <Shell>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}>
            <Stack.Screen name="(main)" />
            <Stack.Screen name="sign-in" />
            <Stack.Screen name="ad" />
            <Stack.Screen name="go-pro" />
            <Stack.Screen name="stats" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="progress-photos" />
            <Stack.Screen name="workout-settings" />
            <Stack.Screen name="developer" />
            <Stack.Screen name="+not-found" />
            <Stack.Screen
              name="menu"
              options={{
                presentation: 'transparentModal',
                animation: 'none',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
          </Stack>
        </Shell>
      </FrameCoverProvider>
    </ThemeProvider>
  );
}
