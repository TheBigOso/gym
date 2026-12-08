/**
 * The Skip (test only) box on the Free plan ad (GYM-82.2). It is loaded only in test and developer builds,
 * from ad-screen.tsx, so a production build does not contain this file at all (GYM-82.3).
 * Its id stays "ad-continue" because the shell check (scripts/check-shell.py) passes the ad with it.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { radius, spacing, type } from '@/constants/theme';

import { adCopy } from './copy';

export function AdTestSkip({ onSkip }: { onSkip: () => void }) {
  return (
    <View style={styles.box} testID="ad-test-box">
      <Button label={adCopy.skip} variant="test" testID="ad-continue" onPress={onSkip} />
      <Text style={type.small} testID="ad-skip-note">
        {adCopy.skipNote}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#5A5A5A',
  },
});
