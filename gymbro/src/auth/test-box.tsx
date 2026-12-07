/**
 * The dashed Test only box on Sign in (GYM-93). It is loaded only in test builds, from sign-in.tsx,
 * so a production build does not contain this file at all.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { radius, spacing, type } from '@/constants/theme';

export function TestBox({
  onNewSession,
  onCurrentSession,
}: {
  onNewSession: () => void;
  onCurrentSession: () => void;
}) {
  return (
    <View style={styles.box} testID="test-box">
      <Text style={type.bodyBold}>Test only: removed before release</Text>
      <Text style={type.small}>These skip the ad and open Home. Real users always return to where they were.</Text>
      <Button label="Sign in, new session (test only)" variant="test" testID="test-new-session" onPress={onNewSession} />
      <Button label="Sign in, current session (test only)" variant="test" testID="test-current-session" onPress={onCurrentSession} />
      <Text style={type.small}>New session: no workout in progress. Current session: back in your workout.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginTop: spacing.sm,
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#5A5A5A',
  },
});
