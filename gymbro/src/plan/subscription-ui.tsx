/**
 * Shared pieces for the subscription buttons (GYM-115 Manage subscription, GYM-116 Switch plan, GYM-199 Keep Pro)
 * and the failed payment card (GYM-117): Go Pro, Profile and Home use them, so every button follows the same
 * rules (manage.ts) and says the same things.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { colors, radius, spacing, type } from '@/constants/theme';

import { manageCopy, manageNote, paymentProblem } from './copy';
import type { ManageAsk } from './manage';
import { openStorePage, openSubscriptionPage, usePlanState, type ManageOutcome } from './plan-store';

/** One subscription button: press opens the store, or keeps the note to show. A second press while busy does nothing. */
export function useSubscriptionPage(ask: ManageAsk) {
  const [note, setNote] = useState<Extract<ManageOutcome, { kind: 'note' }> | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const press = async () => {
    if (busy.current) return;
    busy.current = true;
    const outcome = await openSubscriptionPage(ask).catch((): ManageOutcome => ({ kind: 'note', note: 'cannot-open' }));
    busy.current = false;
    if (!mounted.current) return;
    setNote(outcome.kind === 'note' ? outcome : null);
  };
  return { press: () => void press(), note, clear: () => setNote(null) };
}

/**
 * The note under a subscription button. `notConnected` is the button's own wording for "billing is not connected"
 * (each screen keeps the words it had). A Google Play link is offered when that page works from here.
 */
export function SubscriptionNote({
  note,
  what,
  notConnected,
  testID,
  render,
  renderLink,
}: {
  note: Extract<ManageOutcome, { kind: 'note' }> | null;
  what: 'cancel' | 'change' | 'fix';
  notConnected: string;
  testID: string;
  /** Draws the text, for screens with their own message style. */
  render?: (text: string, testID: string) => ReactNode;
  /** Draws the store link button, for screens with their own button style. */
  renderLink?: (label: string, onPress: () => void, testID: string) => ReactNode;
}) {
  if (!note) return null;
  const text = note.note === 'not-connected' ? notConnected : manageNote(note.note, what);
  const url = note.url;
  return (
    <>
      {render ? (
        render(text, testID)
      ) : (
        <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={type.small} testID={testID}>
          {text}
        </Text>
      )}
      {url
        ? renderLink
          ? renderLink(manageCopy.openPlay, () => void openStorePage(url), `${testID}-link`)
          : <Button label={manageCopy.openPlay} variant="secondary" testID={`${testID}-link`} onPress={() => void openStorePage(url)} />
        : null}
    </>
  );
}

/**
 * "Your payment did not go through" (GYM-117): shown while a failed renewal payment keeps Pro off, with a button
 * that opens the store that billed the plan. Draws nothing otherwise.
 */
export function PaymentProblemCard({ testID = 'payment-problem' }: { testID?: string }) {
  const plan = usePlanState();
  const fix = useSubscriptionPage('fix');
  if (!plan.paymentProblem) return null;
  return (
    <View style={styles.card} testID={testID} accessibilityRole="alert">
      <View style={styles.row}>
        <Icon name="shield" color={colors.accent} />
        <Text accessibilityRole="header" style={[type.heading, styles.flex]} testID={`${testID}-title`}>
          {paymentProblem.title}
        </Text>
      </View>
      <Text style={type.body}>{paymentProblem.body}</Text>
      <Button label={paymentProblem.fix(plan.store)} variant="primary" testID={`${testID}-fix`} onPress={fix.press} />
      <SubscriptionNote note={fix.note} what="fix" notConnected={manageNote('not-connected', 'fix')} testID={`${testID}-note`} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
});
