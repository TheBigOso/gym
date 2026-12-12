/**
 * The Today card at the top of Home (GYM-98, GYM-118, GYM-119, GYM-92).
 * It shows the goal, then either "Build today's workout" with Start workout, or the workout in progress.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Button, TextLink } from '@/components/button';
import { colors, fonts, radius, spacing, type } from '@/constants/theme';
import { useGoTo } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { openPickExercises } from '@/pick/enter';
import { setSession, useSession } from '@/state/session';
import { stopWorkout } from '@/workout/store';

import { comingSoonGroups, groupsWithoutPicks, joinGroups, pickedCount, planSummary } from './groups';

export function TodayCard() {
  const session = useSession();
  const goTo = useGoTo();
  const message = session.todayMessage;
  const picked = pickedCount(session.pickedToday);
  const missing = groupsWithoutPicks(session.selectedGroups, session.pickedToday);

  // The question only stands while a selected group still has nothing picked.
  const asking = session.addExercisesAsk && missing.length > 0;
  const onlyComingSoon =
    session.selectedGroups.length > 0 && session.selectedGroups.every((group) => comingSoonGroups.includes(group));

  const startNow = (note = '') => {
    setSession({ workoutInProgress: true, addExercisesAsk: false, todayMessage: note });
    goTo(screens.workout.path);
  };

  const start = () => {
    // A selected muscle group with nothing picked asks first (GYM-119).
    if (missing.length > 0) {
      setSession({ addExercisesAsk: true, todayMessage: '' });
      return;
    }
    // Only Cardio and Stretching selected: no question, the plan starts and a short line says why (GYM-119).
    startNow(onlyComingSoon ? 'Cardio and Stretching are coming soon.' : '');
  };

  // The sets already checked off are saved to Stats, then the workout ends (GYM-92.2).
  const stop = () => stopWorkout(session);

  return (
    <View style={styles.card} testID="today-card">
      <View style={styles.goalRow}>
        <View style={styles.goalTag}>
          <Text style={styles.goalText} testID="goal-tag">
            Your goal: {session.goal}
          </Text>
        </View>
        <TextLink label="Change" testID="goal-change" onPress={() => goTo(`${screens.workoutSettings.path}?from=/`)} />
      </View>

      {session.unfinishedEarlier && !session.workoutInProgress ? (
        <View style={styles.block} testID="unfinished-card">
          <View style={styles.text}>
            <Text accessibilityRole="header" style={type.heading}>
              Unfinished workout
            </Text>
            <Text style={type.small}>A workout from an earlier day was never finished. Resume it, or finish it now.</Text>
          </View>
          <Button
            label="Resume workout"
            variant="primary"
            testID="unfinished-resume"
            onPress={() => {
              setSession({ unfinishedEarlier: false, workoutInProgress: true });
              goTo(screens.workout.path);
            }}
          />
          {/* Saves the sets already checked off, then closes the old workout (GYM-92.2). */}
          <Button
            label="Finish it now"
            variant="secondary"
            testID="unfinished-finish"
            onPress={() => stopWorkout(session, { how: 'finished' })}
          />
        </View>
      ) : session.workoutInProgress ? (
        <View style={styles.block} testID="workout-in-progress">
          <View style={styles.text}>
            <Text accessibilityRole="header" style={type.heading}>
              Workout in progress
            </Text>
            <Text style={type.small}>
              You have a workout going. The muscle groups you picked for it are already selected.
            </Text>
          </View>
          <Button label="Resume workout" variant="primary" testID="resume-workout" onPress={() => goTo(screens.workout.path)} />
          <Button label="Stop workout" variant="quiet" testID="stop-workout" style={styles.stop} onPress={stop} />
        </View>
      ) : (
        <View style={styles.block}>
          <View style={styles.text}>
            <Text accessibilityRole="header" style={type.heading}>
              {picked > 0 ? 'Your workout today' : 'Build today’s workout'}
            </Text>
            <Text style={type.small} testID="today-sub">
              {picked > 0 ? planSummary(session.pickedToday) : 'Pick your muscle groups below to build today’s workout.'}
            </Text>
          </View>
          {picked > 0 && !asking ? (
            <Button label="Start workout" variant="primary" testID="start-workout" onPress={start} />
          ) : null}
          {picked === 0 && !asking ? (
            <Button
              label="Give me a workout"
              variant="secondary"
              testID="home-give-me-workout"
              onPress={() => {
                // Opens Pick exercises with a workout already made from the groups trained least recently (GYM-905).
                setSession({ giveMeAsk: true, pickStep: 'groups' });
                goTo(screens.pickExercises.path);
              }}
            />
          ) : null}
          {asking ? (
            <View accessibilityRole="alert" style={styles.ask} testID="add-exercises-ask">
              <Text style={type.heading}>Add exercises first?</Text>
              <Text style={type.small}>
                You selected {joinGroups(missing)}. Add exercises for {missing.length > 1 ? 'them' : 'it'} before you start?
              </Text>
              <Button
                label="Add exercises"
                variant="primary"
                testID="ask-add-exercises"
                onPress={() => {
                  setSession({ addExercisesAsk: false });
                  openPickExercises(session.selectedGroups);
                  goTo(screens.pickExercises.path);
                }}
              />
              <Button label="Start now" variant="secondary" testID="ask-start-now" onPress={() => startNow()} />
              <Button label="Cancel" variant="quiet" testID="ask-cancel" onPress={() => setSession({ addExercisesAsk: false })} />
            </View>
          ) : null}
        </View>
      )}

      <Text
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        testID="today-message"
        style={message ? styles.message : styles.messageEmpty}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg + 4,
    borderWidth: 1,
    borderColor: '#6B3A12',
    padding: spacing.lg,
    gap: spacing.md,
  },
  goalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  goalTag: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4, flexShrink: 1 },
  goalText: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.onAccent },
  block: { gap: spacing.md },
  text: { gap: spacing.xs },
  stop: { borderWidth: 1, borderColor: '#5A2A2A' },
  ask: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceRaised,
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
  messageEmpty: { height: 0 },
});
