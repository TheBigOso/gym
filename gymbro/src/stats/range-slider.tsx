/**
 * The shared time range slider (GYM-65, GYM-98): eleven stops from 1 day to 5 years.
 * Slide along the track, tap a stop, or use the arrow keys. The word beside it says the range.
 * Plain react-native views, no slider library.
 */

import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';

import { rangeStops } from './data';

const last = rangeStops.length - 1;

function keyProps(value: number, onChange: (next: number) => void) {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (event: unknown) => {
      const key = event as { key: string; preventDefault: () => void };
      const next =
        key.key === 'ArrowRight' || key.key === 'ArrowUp'
          ? value + 1
          : key.key === 'ArrowLeft' || key.key === 'ArrowDown'
            ? value - 1
            : key.key === 'Home'
              ? 0
              : key.key === 'End'
                ? last
                : null;
      if (next === null) return;
      key.preventDefault();
      onChange(Math.max(0, Math.min(last, next)));
    },
  };
}

export function RangeSlider({
  value,
  onChange,
  rangeWord,
}: {
  value: number;
  onChange: (next: number) => void;
  /** "Today", "Last 7 days"; for an older workout the first stop reads "That day". */
  rangeWord: string;
}) {
  const [width, setWidth] = useState(0);
  const pick = (event: GestureResponderEvent) => {
    if (width <= 0) return;
    const x = Math.max(0, Math.min(width, event.nativeEvent.locationX));
    const next = Math.round((x / width) * last);
    if (next !== value) onChange(next);
  };
  const percent = (value / last) * 100;
  return (
    <View style={styles.wrap} testID="stats-range">
      <View style={styles.head}>
        <Text style={type.label}>Time range</Text>
        <Text style={styles.word} testID="stats-range-word" accessibilityLiveRegion="polite">
          {rangeWord}
        </Text>
      </View>
      <View
        role="slider"
        accessibilityRole="adjustable"
        accessibilityLabel="Time range"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={value}
        aria-valuetext={rangeWord}
        accessibilityValue={{ min: 0, max: last, now: value, text: rangeWord }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => onChange(Math.max(0, Math.min(last, value + (event.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        focusable
        testID="stats-range-track"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={pick}
        onResponderMove={pick}
        {...(keyProps(value, onChange) as object)}
        style={styles.track}>
        <View pointerEvents="none" style={styles.rail} />
        <View pointerEvents="none" style={[styles.fill, { width: `${percent}%` }]} />
        <View pointerEvents="none" style={[styles.thumb, { left: `${percent}%` }]} />
      </View>
      <View style={styles.stops}>
        {rangeStops.map((stop, index) => {
          const on = index === value;
          return (
            <Pressable
              key={stop.short}
              accessibilityRole="button"
              accessibilityLabel={index === 0 ? rangeWord : stop.spoken}
              accessibilityState={{ selected: on }}
              aria-pressed={on}
              testID={`stats-stop-${stop.short}`}
              onPress={() => onChange(index)}
              style={({ pressed }) => [styles.stop, on && styles.stopOn, pressed && styles.pressed]}>
              <Text style={[styles.stopText, on && styles.stopTextOn]}>{stop.short}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const THUMB = 24;

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm },
  word: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.accent },
  track: { height: touchTarget, justifyContent: 'center', marginHorizontal: THUMB / 2, cursor: 'pointer' },
  rail: { position: 'absolute', left: 0, right: 0, height: 6, borderRadius: radius.full, backgroundColor: colors.line },
  fill: { position: 'absolute', left: 0, height: 6, borderRadius: radius.full, backgroundColor: colors.accent },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    marginLeft: -THUMB / 2,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.text,
  },
  stops: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  stop: {
    flexGrow: 1,
    flexBasis: 44,
    minWidth: touchTarget,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  stopOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  stopText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  stopTextOn: { fontFamily: fonts.bodyBold, color: colors.onAccent },
  pressed: { opacity: 0.7 },
});
