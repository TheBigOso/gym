/**
 * The Saved workouts list at the top of the muscle groups step on Pick exercises
 * (GYM-81.4, GYM-125, GYM-126, GYM-127, GYM-128, GYM-177). Tap a row to load it, Remove asks first.
 * The AI coach workout, when there is one, is the first row. In builds that download models, each row has
 * Download all under it (GYM-241, download-all.tsx).
 */

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { useSession } from '@/state/session';

import { DownloadAll } from './download-all';
import { loadSaved, removeSaved, savedTitle, setSavedAsking, useSaved, type SavedWorkout } from './saved-store';

type Ask = { kind: 'replace' | 'remove'; id: string } | null;

export function SavedWorkouts() {
  const session = useSession();
  const store = useSaved();
  const [ask, setAsk] = useState<Ask>(null);
  const [message, setMessage] = useState<{ id: string; text: string } | null>(null);
  const rows: { workout: SavedWorkout; coach: boolean }[] = [
    ...(store.coachWorkout ? [{ workout: store.coachWorkout, coach: true }] : []),
    ...store.saved.map((workout) => ({ workout, coach: false })),
  ];

  const load = (workout: SavedWorkout, replace = false) => {
    const result = loadSaved(workout, session, replace);
    if (result === 'blocked') {
      setAsk(null);
      setMessage({ id: workout.id, text: 'Finish or stop your workout first.' });
    } else if (result === 'ask') {
      setMessage(null);
      setAsk({ kind: 'replace', id: workout.id });
    } else {
      setAsk(null);
      setMessage(null);
    }
  };

  const picked = session.pickedExercises.length;
  // While a question is open the Next bar is hidden, and on the web the question scrolls into view.
  const askRef = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    setSavedAsking(ask !== null);
    if (ask && Platform.OS === 'web') {
      const element = askRef.current as unknown as HTMLElement | null;
      element?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    }
  }, [ask]);
  useEffect(() => () => setSavedAsking(false), []);

  return (
    <View style={styles.section} testID="saved-workouts">
      <Text accessibilityRole="header" style={type.title}>
        Saved workouts
      </Text>
      {rows.length === 0 ? (
        <Text style={type.small} testID="saved-empty">
          No saved workouts yet. Finish a workout and tap Save as a workout to keep it here.
        </Text>
      ) : (
        <View style={styles.list}>
          {rows.map(({ workout, coach }) => {
            const title = savedTitle(workout);
            const count = workout.exercises.length;
            const detail = `${count} ${count === 1 ? 'exercise' : 'exercises'} · ${workout.groups.join(', ')}`;
            const asking = ask?.id === workout.id ? ask.kind : null;
            return (
              <View key={workout.id} style={styles.item}>
                <View style={[styles.row, coach && styles.rowCoach]} testID={`saved-row-${workout.id}`}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Load ${title}. ${detail}${coach ? '. From your AI coach' : ''}`}
                    testID={`saved-load-${workout.id}`}
                    onPress={() => load(workout)}
                    style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
                    {coach ? (
                      <View style={styles.tag}>
                        <Text style={styles.tagText}>From your AI coach</Text>
                      </View>
                    ) : null}
                    <Text numberOfLines={2} style={styles.name}>
                      {title}
                    </Text>
                    <Text numberOfLines={2} style={type.small}>
                      {detail}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${title}`}
                    testID={`saved-remove-${workout.id}`}
                    onPress={() => {
                      setMessage(null);
                      setAsk({ kind: 'remove', id: workout.id });
                    }}
                    style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                </View>
                <DownloadAll workout={workout} title={title} />
                {asking === 'replace' ? (
                  <View ref={askRef} accessibilityRole="alert" style={styles.ask} testID="saved-ask-replace">
                    <Text style={type.heading}>Replace today’s picks?</Text>
                    <Text style={type.small}>
                      Loading {title} replaces the {picked === 1 ? '1 exercise' : `${picked} exercises`} picked today, with {picked === 1 ? 'its' : 'their'} sets.
                    </Text>
                    <View style={styles.askButtons}>
                      <Button label="Replace" variant="primary" testID="saved-replace" style={styles.askButton} onPress={() => load(workout, true)} />
                      <Button label="Cancel" variant="secondary" testID="saved-replace-cancel" style={styles.askButton} onPress={() => setAsk(null)} />
                    </View>
                  </View>
                ) : null}
                {asking === 'remove' ? (
                  <View ref={askRef} accessibilityRole="alert" style={styles.ask} testID="saved-ask-remove">
                    <Text style={type.heading}>Remove {title}?</Text>
                    <Text style={type.small}>It leaves your saved workouts. Today’s picks stay as they are.</Text>
                    <View style={styles.askButtons}>
                      <Button
                        label="Remove"
                        variant="primary"
                        testID="saved-remove-confirm"
                        style={styles.askButton}
                        onPress={() => {
                          setAsk(null);
                          removeSaved(workout.id);
                        }}
                      />
                      <Button label="Cancel" variant="secondary" testID="saved-remove-cancel" style={styles.askButton} onPress={() => setAsk(null)} />
                    </View>
                  </View>
                ) : null}
                {message?.id === workout.id ? (
                  <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.message} testID="saved-message">
                    {message.text}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  list: { gap: spacing.sm },
  item: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  rowCoach: { borderColor: 'rgba(255,122,26,0.55)' },
  main: { flex: 1, minWidth: 0, minHeight: 64, justifyContent: 'center', gap: 2, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  tag: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: colors.accent, marginBottom: 2 },
  tagText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.onAccent },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  remove: {
    minWidth: touchTarget + 40,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderLeftWidth: 1,
    borderLeftColor: colors.line,
  },
  removeText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.textMuted },
  ask: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceRaised,
  },
  askButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  askButton: { flexGrow: 1, flexBasis: 120 },
  message: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: '#FFA35C',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.7 },
});
