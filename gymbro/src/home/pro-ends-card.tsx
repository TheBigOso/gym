/**
 * The Pro ends card on Home (GYM-199, GYM-117): only in the last 14 days of a cancelled Pro.
 * It sits at the bottom of Home and never covers or pushes anything.
 * Keep Pro opens the app store or web billing to turn renewal back on; it does not open the Go Pro page.
 * Billing is not connected yet, so a line says where it will go.
 * Server build (server wave 2): the days left come from the entitlements row (plan-store refreshPlanFacts puts
 * them in the session), and Keep Pro opens the billing store's subscription page when the store is known
 * (GYM-42.7, plan/manage.ts; on the web it keeps the note, as web billing is not chosen). The plan is read again
 * when the app comes back from the store. A failed renewal payment shows "Your payment did not go through" here
 * in the same spot (GYM-117).
 */

import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, radius, spacing, type } from '@/constants/theme';
import { refreshPlanFacts, usePlanState } from '@/plan/plan-store';
import { PaymentProblemCard, SubscriptionNote, useSubscriptionPage } from '@/plan/subscription-ui';
import { useSession } from '@/state/session';

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "14 January" for the day Pro ends. */
export function endDateText(daysLeft: number, from = new Date()): string {
  const end = new Date(from.getFullYear(), from.getMonth(), from.getDate() + daysLeft);
  return `${end.getDate()} ${months[end.getMonth()]}`;
}

/** The Pro ends line, shared by Home and Profile. On the last day (0 days left) it reads "Pro ends today." */
export function proEndsLine(daysLeft: number): string {
  if (daysLeft <= 0) return 'Pro ends today.';
  return `Pro ends on ${endDateText(daysLeft)}. ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left.`;
}

export function ProEndsCard() {
  const session = useSession();
  const plan = usePlanState();
  const keep = useSubscriptionPage('keep');
  // Server build: read the plan once Home shows. Does nothing with the switch off.
  useEffect(() => {
    void refreshPlanFacts();
  }, []);
  const left = session.proEndsInDays;
  if (session.plan !== 'pro') return plan.paymentProblem ? <PaymentProblemCard testID="home-payment-problem" /> : null;
  if (left === null) return null;
  return (
    <View style={styles.card} testID="pro-ends-card">
      <Text accessibilityRole="header" style={type.heading} testID="pro-ends-text">
        {proEndsLine(left)}
      </Text>
      <Button label="Keep Pro" variant="secondary" testID="keep-pro" onPress={keep.press} />
      <SubscriptionNote
        note={keep.note}
        what="change"
        notConnected="This will open the app store or billing page to turn renewal back on. Billing is not connected yet."
        testID="keep-pro-note"
      />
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
});
