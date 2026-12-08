/**
 * The Pro ends card on Home (GYM-199, GYM-117): only in the last 14 days of a cancelled Pro.
 * It sits at the bottom of Home and never covers or pushes anything.
 * Keep Pro opens the app store or web billing to turn renewal back on; it does not open the Go Pro page.
 * Billing is not connected yet, so a line says where it will go.
 */

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, radius, spacing, type } from '@/constants/theme';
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
  const [note, setNote] = useState(false);
  const left = session.proEndsInDays;
  if (session.plan !== 'pro' || left === null) return null;
  return (
    <View style={styles.card} testID="pro-ends-card">
      <Text accessibilityRole="header" style={type.heading} testID="pro-ends-text">
        {proEndsLine(left)}
      </Text>
      <Button label="Keep Pro" variant="secondary" testID="keep-pro" onPress={() => setNote(true)} />
      {note ? (
        <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={type.small} testID="keep-pro-note">
          This will open the app store or billing page to turn renewal back on. Billing is not connected yet.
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
});
