/**
 * GYM-247: the two links to the Privacy policy and Terms of use, used on Sign in and in Profile.
 * `from` tells the legal page where Back goes when it was opened straight from its address.
 */

import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { TextLink } from '@/components/button';
import { spacing, type } from '@/constants/theme';
import { href, screens } from '@/shell/routes';

export function openLegal(which: 'privacy' | 'terms', from: 'sign-in' | 'profile') {
  const screen = which === 'privacy' ? screens.privacy : screens.terms;
  router.push(href(`${screen.path}?from=${from}`));
}

export function LegalLinks({ from, note, testID = 'legal-links' }: { from: 'sign-in' | 'profile'; note?: string; testID?: string }) {
  return (
    <View style={styles.wrap} testID={testID}>
      {note ? (
        <Text style={type.small} testID={`${testID}-note`}>
          {note}
        </Text>
      ) : null}
      <View style={styles.row}>
        <TextLink label="Privacy policy" testID={`${testID}-privacy`} onPress={() => openLegal('privacy', from)} />
        <TextLink label="Terms of use" testID={`${testID}-terms`} onPress={() => openLegal('terms', from)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, width: '100%' },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xl, rowGap: 0 },
});
