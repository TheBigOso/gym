/**
 * The Last session card on Home (GYM-121, GYM-05, GYM-94, GYM-10).
 * Pro: the last finished workout's numbers and the change from last time, with See stats.
 * Free: a locked card in the same place with no numbers and a Go Pro button.
 * A new person with no history sees nothing here; what belongs in this place for them is not decided yet.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Button, TextLink } from '@/components/button';
import { colors, radius, spacing, type } from '@/constants/theme';
import { useGoTo, useOpenGoPro } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { useSession } from '@/state/session';

import { whenDone, type HistoryEntry } from './history';

/** The numbers of one workout day: sets, and weight moved (sets times reps times kilograms). */
function day(entries: HistoryEntry[], daysAgo: number) {
  const items = entries.filter((entry) => entry.daysAgo === daysAgo);
  return {
    sets: items.reduce((sum, entry) => sum + entry.sets, 0),
    kg: items.reduce((sum, entry) => sum + entry.sets * entry.reps * entry.kg, 0),
  };
}

export function lastSessionNumbers(history: HistoryEntry[]) {
  if (history.length === 0) return null;
  const days = [...new Set(history.map((entry) => entry.daysAgo))].sort((a, b) => a - b);
  const last = day(history, days[0]);
  const before = days.length > 1 ? day(history, days[1]) : null;
  return { daysAgo: days[0], ...last, change: before ? last.kg - before.kg : null };
}

function kgText(kg: number): string {
  return `${kg.toLocaleString('en-US')} kg`;
}

export function LastSession() {
  const session = useSession();
  const goTo = useGoTo();
  const openGoPro = useOpenGoPro();
  const numbers = lastSessionNumbers(session.history);
  if (!numbers) return null;

  if (session.plan !== 'pro') {
    return (
      <View style={styles.card} testID="last-session-locked">
        <Text accessibilityRole="header" style={type.title}>
          Last session
        </Text>
        <Text style={type.small}>Go Pro to see the numbers from your last workout and how they changed.</Text>
        <Button label="Go Pro" variant="primary" testID="last-session-go-pro" onPress={openGoPro} />
      </View>
    );
  }
  return (
    <View style={styles.card} testID="last-session">
      <View style={styles.head}>
        <Text accessibilityRole="header" style={type.title}>
          Last session
        </Text>
        <TextLink label="See stats" testID="see-stats" onPress={() => goTo(screens.stats.path)} />
      </View>
      <Text style={type.small}>{whenDone(numbers.daysAgo)}</Text>
      <Text style={type.heading} testID="last-session-numbers">
        {numbers.sets} sets, {kgText(numbers.kg)} moved
      </Text>
      {numbers.change !== null ? (
        <Text style={type.small} testID="last-session-change">
          {numbers.change >= 0 ? '+' : '-'}
          {kgText(Math.abs(numbers.change))} from last time
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
