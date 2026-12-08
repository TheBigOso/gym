/**
 * The Standard sets and reps panel from the gear on Sets and reps (GYM-89, GYM-90, GYM-183, GYM-138).
 * It reads and writes the same values as the panel on Your workout (src/state/today-workout.ts),
 * so a change on either screen shows on the other. When stream 2 lands its shared panel, this one
 * can be swapped for it (see the change note).
 */

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useCoverFrame } from '@/shell/frame-cover';
import { getTodayWorkout, setsFor, setTodayWorkout, useTodayWorkout, type PlannedSet } from '@/state/today-workout';
import { useSession } from '@/state/session';

import { rowsForCount } from './sets';
import { lastTime } from './store';
import { Note, StepButton, SwitchRow } from './ui';

export function StandardPanel({ onClose, onWorkoutSettings }: { onClose: () => void; onWorkoutSettings: () => void }) {
  useCoverFrame(true);
  const today = useTodayWorkout();
  const session = useSession();
  const size = useScreenSize();
  const [message, setMessage] = useState('');
  const [setsDraft, setSetsDraft] = useState<string | null>(null);

  const setLast = (value: boolean) => {
    if (!value && !today.useStandard) {
      setMessage('One of the two has to stay on.');
      return;
    }
    setMessage('');
    setTodayWorkout({ useLastTime: value });
  };
  const setStandard = (value: boolean) => {
    if (!value && !today.useLastTime) {
      setMessage('One of the two has to stay on.');
      return;
    }
    setMessage('');
    setTodayWorkout({ useStandard: value });
  };
  // Plus and minus move by whole numbers and keep a typed half (GYM-138).
  const stepSets = (direction: 1 | -1) => {
    const next = today.standardSets + direction;
    if (next < 1 || next > 10) {
      setMessage(next < 1 ? 'The fewest is 1 set.' : 'The most is 10 sets.');
      return;
    }
    setMessage('');
    setTodayWorkout({ standardSets: next });
  };
  const stepReps = (direction: 1 | -1) => {
    const next = today.standardReps + direction;
    if (next < 1 || next > 30) {
      setMessage(next < 1 ? 'The fewest is 1 rep.' : 'The most is 30 reps.');
      return;
    }
    setMessage('');
    setTodayWorkout({ standardReps: next });
  };
  const commitSets = () => {
    if (setsDraft === null) return;
    const clean = setsDraft.trim();
    setSetsDraft(null);
    if (clean === '' || clean === '.') return;
    const value = Number(clean);
    if (!/^\d{1,2}(\.\d)?$/.test(clean) || !Number.isInteger(value * 2)) {
      setMessage('Sets can be a whole number or a half.');
      return;
    }
    if (value < 1 || value > 10) {
      setMessage(value < 1 ? 'The fewest is 1 set.' : 'The most is 10 sets.');
      return;
    }
    setMessage('');
    setTodayWorkout({ standardSets: value });
  };

  // Every exercise today gets the standard count and reps. Checked sets and all weights stay (GYM-90).
  const applyToToday = () => {
    const workout = getTodayWorkout();
    const sets: Record<string, PlannedSet[]> = { ...workout.sets };
    for (const id of session.pickedExercises) {
      const rows = rowsForCount(setsFor(id, lastTime(session, id, workout.units), workout), workout.standardSets);
      sets[id] = rows.map((row) => (row.done ? row : { ...row, reps: workout.standardReps }));
    }
    setTodayWorkout({ sets });
    setMessage(session.pickedExercises.length > 0 ? `Today's exercises now use ${workout.standardSets} sets of ${workout.standardReps}.` : 'No exercises picked yet.');
  };

  return (
    <View style={[styles.cover, size !== 'phone' && styles.coverWide]} testID="standard-panel">
      <Pressable accessibilityLabel="Close the panel" style={StyleSheet.absoluteFill} onPress={onClose} />
      <View accessibilityViewIsModal role="dialog" aria-label="Standard sets and reps" style={[styles.panel, size !== 'phone' && styles.panelWide]}>
        <ScrollView contentContainerStyle={styles.body}>
          <Text accessibilityRole="header" style={type.title}>
            Standard sets and reps
          </Text>
          <SwitchRow label="Use what I did last time" value={today.useLastTime} onChange={setLast} testID="std-last-time" />
          <SwitchRow label="Use my standard" value={today.useStandard} onChange={setStandard} testID="std-standard" />
          <View style={styles.line}>
            <Text style={[type.bodyBold, styles.lineLabel]}>Sets</Text>
            <StepButton sign="-" label="Fewer standard sets" testID="std-sets-fewer" onPress={() => stepSets(-1)} />
            <TextInput
              accessibilityLabel="Standard sets"
              testID="std-sets"
              value={setsDraft ?? String(today.standardSets)}
              onChangeText={setSetsDraft}
              onFocus={() => setSetsDraft(String(today.standardSets))}
              onBlur={commitSets}
              onSubmitEditing={commitSets}
              inputMode="decimal"
              selectTextOnFocus
              style={styles.box}
            />
            <StepButton sign="+" label="More standard sets" testID="std-sets-more" onPress={() => stepSets(1)} />
          </View>
          <View style={styles.line}>
            <Text style={[type.bodyBold, styles.lineLabel]}>Reps</Text>
            <StepButton sign="-" label="Fewer standard reps" testID="std-reps-fewer" onPress={() => stepReps(-1)} />
            <Text style={[styles.box, styles.boxText]} testID="std-reps">
              {today.standardReps}
            </Text>
            <StepButton sign="+" label="More standard reps" testID="std-reps-more" onPress={() => stepReps(1)} />
          </View>
          <Note text={message} testID="std-message" />
          <Button label="Set today's exercises to my standard" variant="secondary" testID="std-apply" onPress={applyToToday} />
          <View style={styles.settingsLine}>
            <Text style={type.small}>Change your style in </Text>
            <Pressable accessibilityRole="link" accessibilityLabel="Workout settings" testID="std-workout-settings" onPress={onWorkoutSettings} style={styles.linkHit}>
              <Text style={styles.link}>Workout settings</Text>
            </Pressable>
            <Text style={type.small}>to change the standard reps.</Text>
          </View>
          <Button label="Done" variant="primary" testID="std-done" onPress={onClose} />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, zIndex: 50, backgroundColor: colors.scrim, justifyContent: 'flex-end' },
  coverWide: { justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  panel: { maxHeight: '90%', backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  panelWide: { width: '100%', maxWidth: 520, borderRadius: radius.lg },
  body: { padding: spacing.lg, gap: spacing.md },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  lineLabel: { width: 56 },
  box: {
    width: 72,
    minHeight: touchTarget + 4,
    textAlign: 'center',
    fontFamily: fonts.bodyBold,
    fontSize: 20,
    color: colors.text,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  boxText: { lineHeight: touchTarget + 2 },
  settingsLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  linkHit: { minHeight: touchTarget, justifyContent: 'center', paddingRight: 4 },
  link: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.accent, textDecorationLine: 'underline' },
});
