/**
 * The Standard sets and reps panel, opened by the gear on Your workout (GYM-89, GYM-183, GYM-138).
 * Its values live in src/state/today-workout.ts, so the gear on the Workout screen shows the same ones.
 * On a phone it fills the screen; on tablet and computer it sits in the middle.
 * The Workout screen uses this same panel from its gear (joining pass): it passes `visible` and `onClose`,
 * because the Your workout step can stay mounted underneath and keeps its own open flag in its store.
 */

import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { useRestoreFocus } from '@/hooks/use-restore-focus';
import { useScreenSize } from '@/hooks/use-screen-size';
import { open } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { useSession } from '@/state/session';
import { setTodayWorkout, useTodayWorkout } from '@/state/today-workout';

import { setTodayToStandard } from './actions';
import { Stepper, Switch } from './controls';
import { checkSets, stepSets, stepStandardReps } from './numbers';
import { setView, useView } from './store';

export function StandardPanel({ visible, onClose }: { visible?: boolean; onClose?: () => void } = {}) {
  const view = useView();
  const shown = visible ?? view.panelOpen;
  useRestoreFocus(shown);
  const workout = useTodayWorkout();
  const session = useSession();
  const size = useScreenSize();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [message, setMessage] = useState('');
  const [done, setDone] = useState('');
  const close = () => {
    setMessage('');
    setDone('');
    if (onClose) onClose();
    else setView({ panelOpen: false });
  };

  // Both boxes cannot be off: turning off the last one keeps it on and says why (GYM-89).
  const flip = (key: 'useLastTime' | 'useStandard', next: boolean) => {
    const other = key === 'useLastTime' ? workout.useStandard : workout.useLastTime;
    if (!next && !other) {
      setMessage('One of these has to stay on, so every exercise has numbers to start from.');
      return;
    }
    setMessage('');
    setTodayWorkout({ [key]: next });
  };

  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={close}>
      <View style={[styles.scrim, size !== 'phone' && styles.scrimWide]}>
        <View
          accessibilityViewIsModal
          aria-modal
          role="dialog"
          aria-label="Standard sets and reps"
          style={[styles.sheet, size === 'phone' ? [styles.sheetPhone, { paddingTop: insets.top, paddingBottom: insets.bottom }] : [styles.sheetWide, { height: Math.min(height - 48, 700) }]]}
          testID="standard-panel">
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[type.title, styles.title]}>
              Standard sets and reps
            </Text>
            <Button label="Done" variant="primary" testID="standard-done" style={styles.done} onPress={close} />
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
            <Switch label="Use what I did last time" on={workout.useLastTime} onChange={(next) => flip('useLastTime', next)} testID="use-last-time" />
            <Text style={type.small}>An exercise done before starts with last time&apos;s sets, reps and weight.</Text>
            <Switch label="Use my standard" on={workout.useStandard} onChange={(next) => flip('useStandard', next)} testID="use-standard" />
            <Text style={type.small}>An exercise never done before starts at your standard sets and reps.</Text>
            {message ? (
              <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.message} testID="standard-message">
                {message}
              </Text>
            ) : null}
            <View style={styles.steppers}>
              <Stepper
                title="Standard sets"
                value={workout.standardSets}
                less="Fewer standard sets"
                more="More standard sets"
                testID="standard-sets"
                onLess={() => setTodayWorkout({ standardSets: stepSets(workout.standardSets, -1) })}
                onMore={() => setTodayWorkout({ standardSets: stepSets(workout.standardSets, 1) })}
                onCommit={(next) => {
                  const checked = checkSets(next);
                  if ('message' in checked) {
                    setMessage(checked.message);
                    return checked.message;
                  }
                  setMessage('');
                  setTodayWorkout({ standardSets: checked.value });
                  return null;
                }}
              />
              <Stepper
                title="Standard reps"
                value={workout.standardReps}
                less="Fewer standard reps"
                more="More standard reps"
                testID="standard-reps"
                typeable={false}
                onLess={() => setTodayWorkout({ standardReps: stepStandardReps(workout.standardReps, -1) })}
                onMore={() => setTodayWorkout({ standardReps: stepStandardReps(workout.standardReps, 1) })}
                onCommit={() => null}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Set today's exercises to my standard"
              testID="set-to-standard"
              onPress={() => {
                setTodayToStandard(session.pickedExercises, session.history);
                setDone(session.pickedExercises.length > 0 ? 'Today\'s exercises are set to your standard.' : 'Nothing is picked yet.');
              }}
              style={({ pressed }) => [styles.wideButton, pressed && styles.pressed]}>
              <Text style={styles.wideText}>Set today&apos;s exercises to my standard</Text>
            </Pressable>
            {done ? (
              <Text accessibilityLiveRegion="polite" style={type.small} testID="set-to-standard-done">
                {done}
              </Text>
            ) : null}
            <View style={styles.styleLine} testID="style-line">
              <Text style={type.small}>Change your style in </Text>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Workout settings"
                testID="open-workout-settings"
                onPress={() => {
                  close();
                  open(screens.workoutSettings.path);
                }}
                style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                <Text style={styles.linkText}>Workout settings</Text>
              </Pressable>
              <Text style={type.small}> to change the standard reps.</Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.background },
  scrimWide: { backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  sheet: { backgroundColor: colors.background, width: '100%' },
  sheetPhone: { flex: 1 },
  sheetWide: {
    // No flex here: on the web flex: 0 or 1 sets a zero flex basis, which wins over the height and squashes the panel.
    maxWidth: 560,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.sm },
  title: { flex: 1, minWidth: 0 },
  done: { minWidth: 96, paddingHorizontal: spacing.lg },
  scroll: { flex: 1 },
  body: { gap: spacing.sm, padding: spacing.lg, paddingTop: spacing.sm },
  message: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: '#FFA35C',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  steppers: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xl, marginVertical: spacing.md },
  wideButton: {
    minHeight: touchTarget + 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceRaised,
  },
  wideText: { fontFamily: fonts.displayBold, fontSize: 19, color: colors.text, textAlign: 'center' },
  styleLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: spacing.md },
  link: { minHeight: touchTarget, justifyContent: 'center' },
  linkText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.accent, textDecorationLine: 'underline' },
  pressed: { opacity: 0.7 },
});
