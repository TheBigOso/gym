/**
 * The conversation on screen 10 (GYM-19, GYM-79, GYM-196, GYM-47): messages and answers, suggested exercise
 * cards that open the exercise on the Workout screen, Add to today's workout with Undo, and the video message
 * with its form check. Answers are text only in the first build (GYM-179).
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { useGoTo } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { setSession, useSession } from '@/state/session';
import { useTodayWorkout } from '@/state/today-workout';

import { addToToday, deleteVideo, numbersText, undoAdd } from './actions';
import { formCheck, notMedicalAdvice, type CoachExercise } from './stand-in';
import { useCoach, type CoachMessage } from './store';

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function SuggestionCard({ exercise }: { exercise: CoachExercise }) {
  const goTo = useGoTo();
  const today = useTodayWorkout();
  const numbers = numbersText(exercise, today.units);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${exercise.name} on the Workout screen. ${numbers}`}
      testID={`coach-card-${exercise.id}`}
      onPress={() => {
        setSession({ openedExercise: exercise.id });
        goTo(screens.workout.path);
      }}
      style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}>
      <Text style={type.bodyBold}>{exercise.name}</Text>
      <Text style={styles.numbers}>{numbers}</Text>
      <Text style={type.small}>{exercise.reason}</Text>
    </Pressable>
  );
}

function Suggestions({ item }: { item: CoachMessage }) {
  const session = useSession();
  const suggestions = item.suggestions ?? [];
  const count = item.added?.length ?? 0;
  return (
    <View style={styles.suggestions}>
      <View style={styles.cards}>
        {suggestions.map((exercise) => (
          <SuggestionCard key={exercise.id} exercise={exercise} />
        ))}
      </View>
      {item.added ? (
        <View style={styles.added} testID={`coach-added-${item.id}`} accessibilityLiveRegion="polite">
          <Text style={[type.bodyBold, styles.addedText]}>
            {count === 0
              ? 'Already in today\'s workout.'
              : `Added ${count === 1 ? '1 exercise' : `${count} exercises`} to today's workout.`}
          </Text>
          <Button label="Undo" variant="secondary" testID={`coach-undo-add-${item.id}`} onPress={() => undoAdd(item.id, session.pickedExercises)} />
        </View>
      ) : (
        <Button
          label="Add to today's workout"
          variant="primary"
          testID={`coach-add-${item.id}`}
          onPress={() => addToToday(item.id, session.pickedExercises)}
        />
      )}
    </View>
  );
}

function VideoMessage({ item }: { item: CoachMessage }) {
  const video = item.video!;
  if (video.deleted) {
    return (
      <Text style={type.small} testID={`coach-video-deleted-${item.id}`}>
        Video deleted.
      </Text>
    );
  }
  return (
    <View style={styles.video} testID={`coach-video-${item.id}`}>
      <View style={styles.videoThumb} accessible accessibilityLabel={`Video: ${video.title}, ${clock(video.seconds)}`}>
        <Text style={styles.play}>Video</Text>
      </View>
      <View style={styles.videoText}>
        <Text style={type.bodyBold}>{video.title}</Text>
        <Text style={type.small}>{clock(video.seconds)}</Text>
      </View>
      <Button label="Delete video" variant="quiet" testID={`coach-video-delete-${item.id}`} onPress={() => deleteVideo(item.id)} style={styles.delete} />
    </View>
  );
}

function FormCheck() {
  return (
    <View style={styles.formCheck} testID="coach-form-check">
      <Text style={styles.subhead}>Looks good</Text>
      {formCheck.good.map((point) => (
        <Text key={point.at} style={type.body}>
          <Text style={styles.time}>{clock(point.at)} </Text>
          {point.text}
        </Text>
      ))}
      <Text style={styles.subhead}>To fix</Text>
      {formCheck.fix.map((point) => (
        <Text key={point.at} style={type.body}>
          <Text style={styles.time}>{clock(point.at)} </Text>
          {point.text}
        </Text>
      ))}
    </View>
  );
}

export function Chat() {
  const coach = useCoach();
  return (
    <View style={styles.chat} testID="coach-chat" accessibilityRole="list" accessibilityLabel="Conversation with the AI coach">
      {coach.messages.map((item) => {
        const mine = item.from === 'me';
        return (
          <View
            key={item.id}
            accessibilityRole="listitem"
            testID={`coach-msg-${item.id}`}
            style={[styles.message, mine ? styles.mine : styles.theirs]}>
            <Text style={styles.who}>{mine ? 'You' : 'AI coach'}</Text>
            {item.video ? <VideoMessage item={item} /> : <Text style={type.body}>{item.text}</Text>}
            {item.formCheck ? <FormCheck /> : null}
            {item.suggestions?.length ? <Suggestions item={item} /> : null}
            {item.advice ? <Text style={styles.advice}>{notMedicalAdvice}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chat: { gap: spacing.md },
  message: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, maxWidth: '100%' },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.line, maxWidth: 520 },
  theirs: { alignSelf: 'stretch', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  who: { ...type.label, color: colors.accent },
  advice: { ...type.small, fontSize: 13 },
  suggestions: { gap: spacing.sm },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  suggestion: {
    flexGrow: 1,
    flexBasis: 180,
    minHeight: touchTarget,
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceRaised,
  },
  numbers: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.accent },
  pressed: { opacity: 0.7 },
  added: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
  },
  addedText: { flexGrow: 1, flexShrink: 1, flexBasis: 160 },
  video: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  videoThumb: {
    width: 96,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: '#2A2A2A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.textMuted },
  videoText: { flexGrow: 1, flexShrink: 1, flexBasis: 100, gap: 2 },
  delete: { minHeight: touchTarget, paddingHorizontal: spacing.md },
  formCheck: { gap: spacing.xs },
  subhead: { ...type.label, color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: spacing.xs },
  time: { fontFamily: fonts.bodyBold, color: colors.accent },
});
