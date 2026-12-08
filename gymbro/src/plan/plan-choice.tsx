/**
 * The Monthly or Yearly choice on the Pro card (GYM-75, GYM-94). Exactly one is chosen at a time.
 * A radio group: tap a tile, or on the web use Space, Enter or the arrow keys.
 */

import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';

import { planOptions } from './copy';
import type { ProKind } from './plan-store';

function keys(kind: ProKind, onChoose: (kind: ProKind) => void) {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (event: unknown) => {
      const key = event as { key: string; preventDefault: () => void };
      if (key.key === ' ' || key.key === 'Enter') {
        key.preventDefault();
        onChoose(kind);
      } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key.key)) {
        key.preventDefault();
        onChoose(kind === 'monthly' ? 'yearly' : 'monthly');
      }
    },
  };
}

export function PlanChoice({
  chosen,
  onChoose,
  sideBySide,
}: {
  chosen: ProKind;
  onChoose: (kind: ProKind) => void;
  sideBySide: boolean;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Choose a Pro plan"
      style={[styles.group, sideBySide && styles.groupRow]}
      testID="plan-choice">
      {planOptions.map((option) => {
        const on = option.kind === chosen;
        return (
          <Pressable
            key={option.kind}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={`${option.name}, ${option.price}, ${option.billed}${option.badge ? `, ${option.badge}` : ''}`}
            testID={`plan-${option.kind}`}
            onPress={() => onChoose(option.kind)}
            {...(keys(option.kind, onChoose) as object)}
            style={({ pressed }) => [styles.tile, sideBySide && styles.tileRow, on && styles.tileOn, pressed && styles.pressed]}>
            <View style={styles.head}>
              <View style={[styles.dot, on && styles.dotOn]}>{on ? <View style={styles.dotInner} /> : null}</View>
              <Text style={[type.bodyBold, styles.name]}>{option.name}</Text>
              {option.badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{option.badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.price}>{option.price}</Text>
            <Text style={type.small}>{option.billed}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  groupRow: { flexDirection: 'row' },
  tile: {
    minHeight: touchTarget,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surfaceRaised,
  },
  tileRow: { flex: 1, minWidth: 0 },
  tileOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  pressed: { opacity: 0.7 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  dot: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: { borderColor: colors.accent },
  dotInner: { width: 10, height: 10, borderRadius: radius.full, backgroundColor: colors.accent },
  name: { flexShrink: 1 },
  badge: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.onAccent },
  price: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.text },
});
