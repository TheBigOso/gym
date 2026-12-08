/**
 * Screen 4, Pick exercises (GYM-06, GYM-51, GYM-83, GYM-81). Slice 1: the frame, the step switch
 * and the muscle groups step. The exercise list and Your workout steps are placeholders until their slices.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fonts, radius, spacing, type } from '@/constants/theme';
import { useScreenSize } from '@/hooks/use-screen-size';
import { NextBar } from '@/home/next-bar';
import { MuscleGroups } from '@/home/muscle-groups';
import { SearchBox } from '@/home/search-box';
import { open } from '@/shell/navigate';
import { PlaceholderButton } from '@/shell/placeholder';
import { screens } from '@/shell/routes';
import { setSession, useSession } from '@/state/session';

import { ExerciseBar, ExerciseStep } from './exercise-step';
import { useSaved } from './saved/saved-store';
import { SavedWorkouts } from './saved/saved-workouts';
import { StepSwitch } from './step-switch';

export function PickScreen() {
  const size = useScreenSize();
  const wide = size !== 'phone';
  const session = useSession();
  const savedAsking = useSaved().asking;
  // The "pick a group first" message shows only while the picks are still the empty set it was raised for.
  const [asked, setAsked] = useState(false);
  const message = asked && session.selectedGroups.length === 0 ? 'Pick a muscle group first.' : '';
  // Leaving Pick exercises puts it back on the first step and empties the search box for the next visit.
  useFocusEffect(useCallback(() => () => setSession({ pickStep: 'groups', searchText: '' }), []));

  const next = () => {
    if (session.selectedGroups.length === 0) {
      setAsked(true);
      return;
    }
    setAsked(false);
    setSession({ pickStep: 'exercises' });
  };

  return (
    <View style={styles.root} testID={`screen-${screens.pickExercises.number}`}>
      <ScrollView contentContainerStyle={[styles.body, wide && styles.bodyWide]}>
        <View style={styles.stack}>
          <StepSwitch />
          {session.pickStep === 'groups' ? (
            <>
              {size === 'phone' ? <SearchBox /> : null}
              <SavedWorkouts />
              <MuscleGroups maxColumns={wide ? 3 : 2} />
              {message ? (
                <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.message} testID="pick-message">
                  {message}
                </Text>
              ) : null}
            </>
          ) : session.pickStep === 'exercises' ? (
            <ExerciseStep />
          ) : (
            <View style={styles.panel} testID="pick-workout-step">
              <Text accessibilityRole="header" style={type.title}>
                Your workout
              </Text>
              <Text style={type.small}>Your workout comes in a later slice.</Text>
              <Button label="Back to Pick exercises" variant="secondary" testID="back-to-exercises" onPress={() => setSession({ pickStep: 'exercises' })} />
              <PlaceholderButton
                label={`Open ${screens.workout.number} ${screens.workout.name}`}
                testID={`open-${screens.workout.number}`}
                onPress={() => open(screens.workout.path)}
              />
            </View>
          )}
        </View>
      </ScrollView>
      {session.pickStep === 'groups' && session.searchText.trim() === '' && !savedAsking ? (
        <View style={[styles.barSlot, wide && styles.barSlotWide]} pointerEvents="box-none">
          <NextBar onPick={next} />
        </View>
      ) : session.pickStep === 'exercises' ? (
        <View style={[styles.barSlot, wide && styles.barSlotWide]} pointerEvents="box-none">
          <ExerciseBar />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: spacing.lg, paddingBottom: 190 },
  bodyWide: { padding: spacing.xl, paddingBottom: 190 },
  stack: { gap: spacing.xl },
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  message: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: '#FFA35C',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  barSlot: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md },
  barSlotWide: { left: spacing.xl, right: spacing.xl, bottom: spacing.xl },
});
