/**
 * Small controls shared by the Your workout step and the Standard sets and reps panel:
 * a number to tap and type in, the minus and plus buttons around it, and an on or off switch.
 */

import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fonts, radius, spacing, touchTarget } from '@/constants/theme';

import { cleanTyping, raw, readTyped, show } from './numbers';

/**
 * A number that is typed in when tapped (GYM-138). One digit after the point; a lone point or an empty box
 * keeps the old number. `onCommit` returns a message when the number is not accepted.
 */
export function NumberBox({
  value,
  label,
  onCommit,
  testID,
  wide,
  typeable = true,
  onMinus,
}: {
  value: number;
  label: string;
  onCommit: (next: number) => string | null;
  testID: string;
  wide?: boolean;
  typeable?: boolean;
  /** A minus sign was typed (it is dropped from the box); the caller says why, for example "Weight can't be below 0." */
  onMinus?: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);
  const commit = () => {
    if (cancelled.current) {
      cancelled.current = false;
      setDraft(null);
      return;
    }
    if (draft === null) return;
    const typed = readTyped(draft);
    setDraft(null);
    if (typed !== null && typed !== value) onCommit(typed);
  };
  if (!typeable) {
    return (
      <View accessible accessibilityLabel={`${label}: ${show(value)}`} style={[styles.box, wide && styles.boxWide]} testID={testID}>
        <Text style={styles.number}>{show(value)}</Text>
      </View>
    );
  }
  return (
    <TextInput
      accessibilityLabel={label}
      testID={testID}
      value={draft ?? show(value)}
      inputMode="decimal"
      keyboardType="decimal-pad"
      selectTextOnFocus
      onFocus={() => setDraft(raw(value))}
      onChangeText={(text) => {
        // A minus is never taken: with onMinus the box keeps what it had and the caller says why.
        if (text.includes('-') && onMinus) {
          onMinus();
          return;
        }
        setDraft(cleanTyping(text));
      }}
      onBlur={commit}
      onSubmitEditing={commit}
      {...(Platform.OS === 'web'
        ? ({
            onKeyPress: (event: { nativeEvent: { key: string }; target?: { blur?: () => void } }) => {
              // Escape puts the old number back.
              if (event.nativeEvent.key === 'Escape') {
                cancelled.current = true;
                setDraft(null);
                (event.target as { blur?: () => void } | undefined)?.blur?.();
              }
            },
          } as object)
        : {})}
      style={[styles.box, styles.input, wide && styles.boxWide]}
    />
  );
}

/** A round minus or plus button. */
export function StepButton({ sign, label, onPress, testID }: { sign: '-' | '+'; label: string; onPress: () => void; testID: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
      <Text style={styles.stepText}>{sign === '-' ? '−' : '+'}</Text>
    </Pressable>
  );
}

/** Minus, the number, plus, with a small label above. */
export function Stepper({
  title,
  value,
  less,
  more,
  onLess,
  onMore,
  onCommit,
  testID,
  wide,
  typeable,
  onMinus,
}: {
  title: string;
  value: number;
  less: string;
  more: string;
  onLess: () => void;
  onMore: () => void;
  onCommit: (next: number) => string | null;
  testID: string;
  wide?: boolean;
  typeable?: boolean;
  onMinus?: () => void;
}) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.stepRow}>
        <StepButton sign="-" label={less} onPress={onLess} testID={`${testID}-less`} />
        <NumberBox value={value} label={title} onCommit={onCommit} testID={`${testID}-value`} wide={wide} typeable={typeable} onMinus={onMinus} />
        <StepButton sign="+" label={more} onPress={onMore} testID={`${testID}-more`} />
      </View>
    </View>
  );
}

/** An on or off switch row. Space and Enter flip it on the web. */
export function Switch({ label, on, onChange, testID }: { label: string; on: boolean; onChange: (next: boolean) => void; testID: string }) {
  const flip = () => onChange(!on);
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      aria-checked={on}
      testID={testID}
      onPress={flip}
      {...({
        onKeyDown: (event: { key: string; preventDefault: () => void }) => {
          if (event.key === ' ') {
            event.preventDefault();
            flip();
          }
        },
      } as object)}
      style={({ pressed }) => [styles.switchRow, pressed && styles.pressed]}>
      <Text style={styles.switchText}>{label}</Text>
      <View style={[styles.track, on && styles.trackOn]}>
        <View style={[styles.knob, on && styles.knobOn]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    minWidth: 64,
    height: touchTarget + 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  boxWide: { minWidth: 88 },
  input: { width: 64, textAlign: 'center', color: colors.text, fontFamily: fonts.bodyBold, fontSize: 18 },
  number: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 18 },
  step: {
    width: touchTarget + 4,
    height: touchTarget + 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 24, lineHeight: 26 },
  stepper: { gap: spacing.xs },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.textMuted },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: touchTarget + 4 },
  switchText: { flex: 1, fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  track: { width: 46, height: 26, borderRadius: 13, backgroundColor: colors.line, justifyContent: 'center', paddingHorizontal: 3 },
  trackOn: { backgroundColor: colors.accent },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.text },
  knobOn: { alignSelf: 'flex-end', backgroundColor: colors.onAccent },
  pressed: { opacity: 0.7 },
});
