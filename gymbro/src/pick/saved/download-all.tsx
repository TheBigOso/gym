/**
 * Download all for a saved workout (GYM-241 finish), under its row in Saved workouts: saves the 3D animations of
 * every exercise in the workout ahead of time, for a gym with no signal. It shares one downloads state with Save for
 * offline on the Workout screen (one batch at a time), uses Wi-Fi only unless that is turned off on Profile, and goes
 * on by itself when the connection or Wi-Fi comes back. Shown only in builds that download models (server builds);
 * test builds and builds with the server switch off bundle the models, so nothing shows there.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { saveForOffline } from '@/exercises/model-source';
import { useOfflineBatch } from '@/exercises/use-offline-batch';

import type { SavedWorkout } from './saved-store';

export function DownloadAll({ workout, title }: { workout: SavedWorkout; title: string }) {
  const forKey = `saved:${workout.id}`;
  const batch = useOfflineBatch(
    workout.exercises.map((exercise) => exercise.id),
    forKey
  );
  if (!batch.shown) return null;
  const { withModel, missing, saving } = batch;
  const count = withModel.length;
  const allSaved = missing !== null && missing.length === 0;
  const off = Boolean(saving) || batch.busy || missing === null || allSaved;
  const line = saving
    ? batch.savingText
    : missing === null
      ? 'Checking what is saved on this device'
      : allSaved
        ? `All ${count} 3D animations are saved. They play with no signal.`
        : `${count - missing.length} of ${count} 3D animations saved on this device`;
  return (
    <View style={styles.box} testID={`saved-download-${workout.id}`}>
      <View style={styles.top}>
        <Text style={[type.small, styles.line]} testID={`saved-download-line-${workout.id}`} accessibilityLiveRegion="polite">
          {line}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Download all of ${title} for offline use`}
          accessibilityState={{ disabled: off }}
          disabled={off}
          testID={`saved-download-button-${workout.id}`}
          onPress={() => void saveForOffline(withModel, forKey)}
          style={({ pressed }) => [styles.button, off && styles.off, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>{saving ? 'Saving...' : allSaved ? 'Saved' : 'Download all'}</Text>
        </Pressable>
      </View>
      {saving ? (
        <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.fill, { width: `${batch.share * 100}%` }]} />
        </View>
      ) : null}
      {batch.note ? (
        <Text style={[type.small, batch.noteTone === 'warn' && styles.warn]} testID={`saved-download-note-${workout.id}`} accessibilityLiveRegion="polite">
          {batch.note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs, paddingHorizontal: spacing.xs },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  line: { flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0 },
  bar: { height: 6, borderRadius: radius.full, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.accent },
  warn: { color: '#FFA35C' },
  button: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceRaised,
  },
  buttonText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  off: { opacity: 0.5 },
  pressed: { opacity: 0.7 },
});
