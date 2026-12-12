/**
 * The workouts by local day behind the week strip on Home and the Workout history calendar (GYM-272), and the card
 * that lists one day's workout. The days come from the same workout history as Stats (allWorkouts: today's finished
 * workouts on the device plus the history read from the server, or the stand-in), so they work offline from the
 * device's log and fill in after sync.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { useGoTo } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { setSession, useSession } from '@/state/session';
import { useTodayWorkout } from '@/state/today-workout';
import { allWorkouts, type StatsWorkout } from '@/stats/data';

import { addDays, byDay, dayKeyAt, daysFrom, longDay, movedBy, movedText, setsLine, todayKey } from './calendar';
import { joinGroups } from './groups';

export type DayWorkout = StatsWorkout & { day: string };

/** Today, the unit, and every finished workout by its local day. */
export function useWorkoutDays(): { today: string; units: 'lb' | 'kg'; days: Map<string, DayWorkout[]> } {
  const session = useSession();
  const workout = useTodayWorkout();
  const today = todayKey();
  const units = workout.units;
  const all = allWorkouts(workout.finished, session.history, units);
  // A workout finished on this device today can also come back in the history after sync: list it once.
  const doneToday = new Set(all.filter((item) => item.today && item.daysAgo === 0).flatMap((item) => item.exercises.map((exercise) => exercise.id)));
  const synced = (item: StatsWorkout) => !item.today && item.daysAgo === 0 && doneToday.size > 0 && item.exercises.every((exercise) => doneToday.has(exercise.id));
  const list: DayWorkout[] = all.filter((item) => !synced(item)).map((item) => ({
    ...item,
    // A workout finished on this device keeps the exact moment, so it lands on its own local day; the history
    // gives whole days ago.
    day: item.today ? dayKeyAt(item.today.finishedAt) : addDays(today, -item.daysAgo),
  }));
  return { today, units, days: byDay(list) };
}

/** The muscle groups of a day's workouts: "Chest and Arms". */
export function dayGroups(workouts: DayWorkout[]): string {
  return joinGroups([...new Set(workouts.flatMap((item) => item.groups))]);
}

export function workoutMoved(workout: StatsWorkout): number {
  return workout.exercises.reduce((sum, exercise) => sum + movedBy(exercise.sets), 0);
}

/** A right-pointing arrow: the back arrow turned round. */
export function ForwardIcon({ size = 20, color = colors.textMuted }: { size?: number; color?: string }) {
  return (
    <View style={styles.flip}>
      <Icon name="back" size={size} color={color} />
    </View>
  );
}

/** One day: its exercises, sets and weight moved, or Rest day. Tapping an exercise opens its Exercise page. */
export function DayDetail({ day, today, workouts, units }: { day: string; today: string; workouts: DayWorkout[]; units: 'lb' | 'kg' }) {
  const goTo = useGoTo();
  const open = (id: string) => {
    setSession({ openedExercise: id });
    goTo(screens.workout.path);
  };
  const groups = dayGroups(workouts);
  const future = daysFrom(day, today) < 0;
  const empty = future ? 'Still to come.' : day === today ? 'No workout yet today.' : 'Rest day';
  return (
    <View style={styles.card} testID="day-detail" accessibilityLiveRegion="polite">
      <Text accessibilityRole="header" style={styles.title} testID="day-detail-title">
        {longDay(day, today)}
        {groups ? ` · ${groups}` : ''}
      </Text>
      {workouts.length === 0 ? (
        <Text style={type.small} testID="day-rest">
          {empty}
        </Text>
      ) : (
        workouts.map((workout, index) => (
          <View key={workout.key} style={styles.workout} testID={`day-workout-${index}`}>
            {workouts.length > 1 ? (
              <Text style={type.label}>
                Workout {index + 1} of {workouts.length}
              </Text>
            ) : null}
            {workout.exercises.map((exercise) => {
              const line = setsLine(exercise.sets, units);
              return (
                <Pressable
                  key={exercise.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${exercise.name}. ${line}. Open the Exercise page`}
                  testID={`day-exercise-${exercise.id}`}
                  onPress={() => open(exercise.id)}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <View style={styles.mark}>
                    <View style={styles.ring} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.name} numberOfLines={2}>
                      {exercise.name}
                    </Text>
                    <Text style={type.small} numberOfLines={1}>
                      {line}
                    </Text>
                  </View>
                  <ForwardIcon />
                </Pressable>
              );
            })}
            <Text style={styles.total} testID={`day-total-${index}`}>
              {movedText(workoutMoved(workout), units)}
              {workout.minutes > 0 ? ` · ${workout.minutes} min` : ''}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

export const cardStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg + 4,
  borderWidth: 1,
  borderColor: colors.line,
  padding: spacing.lg,
} as const;

const styles = StyleSheet.create({
  card: { ...cardStyle, gap: spacing.md },
  title: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.text },
  workout: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touchTarget + 8, paddingVertical: spacing.xs },
  pressed: { opacity: 0.7 },
  mark: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.accent },
  rowText: { flex: 1, minWidth: 0, gap: 1 },
  name: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  total: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.accent, marginTop: spacing.xs },
  flip: { transform: [{ rotate: '180deg' }] },
});
