/**
 * Save for offline (GYM-241): downloads the 3D animations of today's picked exercises ahead of time, for gyms with no
 * signal (Ryan's plan). Shown only in builds that download models (server builds); test builds bundle them, so
 * there is nothing to save. Exercises without a model yet are skipped.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { saveForOffline } from '@/exercises/model-source';
import { useOfflineBatch } from '@/exercises/use-offline-batch';

import { Section } from './ui';

export function SaveOffline({ ids }: { ids: string[] }) {
  const batch = useOfflineBatch(ids, 'save');
  if (!batch.shown) return null;
  const { withModel, missing, saving } = batch;
  const off = Boolean(saving) || batch.busy || missing === null || missing.length === 0;
  const line = saving
    ? batch.savingText
    : missing === null
      ? 'Checking what is saved on this device'
      : missing.length === 0
        ? `All ${withModel.length} of today's 3D animations are saved. They play with no signal.`
        : `${withModel.length - missing.length} of ${withModel.length} of today's 3D animations are saved on this device.`;
  return (
    <Section title="Save for offline" testID="save-offline">
      <Text style={type.body}>For a gym with no signal: save today&apos;s exercises now, while you are online.</Text>
      <Text style={type.small} testID="save-offline-line" accessibilityLiveRegion="polite">
        {line}
      </Text>
      {saving ? (
        <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.fill, { width: `${batch.share * 100}%` }]} />
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save today's exercises for offline use"
        accessibilityState={{ disabled: off }}
        disabled={off}
        testID="save-offline-button"
        onPress={() => void saveForOffline(withModel, 'save')}
        style={({ pressed }) => [styles.button, off && styles.off, pressed && styles.pressed]}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save for offline'}</Text>
      </Pressable>
      {batch.note ? (
        <Text style={[type.small, batch.noteTone === 'warn' && styles.warn]} testID="save-offline-note" accessibilityLiveRegion="polite">
          {batch.note}
        </Text>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  bar: { height: 6, borderRadius: radius.full, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.accent },
  warn: { color: '#FFA35C' },
  button: {
    minHeight: touchTarget,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceRaised,
  },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  off: { opacity: 0.5 },
  pressed: { opacity: 0.7 },
});
