/**
 * The time range (GYM-65, GYM-68): a slider with eleven stops from 1 day to 5 years, and a button for each stop.
 * Slide it, tap a stop, or use the arrow keys. It opens on 90 days.
 */

import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { colors, spacing, touchTarget, type } from '@/constants/theme';

import { Chip, shared } from './controls';
import { ranges } from './data';

const knobSize = 26;

export function TimeRange({ value, onChange }: { value: number; onChange: (index: number) => void }) {
  const [width, setWidth] = useState(0);
  const left = useRef(0);
  const last = ranges.length - 1;

  const pick = (pageX: number) => {
    if (width <= 0) return;
    const usable = width - knobSize;
    const ratio = Math.min(1, Math.max(0, (pageX - left.current - knobSize / 2) / usable));
    const index = Math.round(ratio * last);
    if (index !== value) onChange(index);
  };

  const keys =
    Platform.OS === 'web'
      ? {
          onKeyDown: (event: { key: string; preventDefault: () => void }) => {
            const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
            if (event.key in moves) {
              event.preventDefault();
              onChange(Math.min(last, Math.max(0, value + moves[event.key])));
            } else if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault();
              onChange(event.key === 'Home' ? 0 : last);
            }
          },
        }
      : {};

  const position = width > 0 ? (value / last) * (width - knobSize) : 0;

  return (
    <View style={styles.wrap}>
      <Text style={type.small} testID="range-label">
        Last {ranges[value].label}
      </Text>
      <View
        role="slider"
        accessibilityLabel="Time range"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={value}
        aria-valuetext={ranges[value].label}
        accessibilityValue={{ min: 0, max: last, now: value, text: ranges[value].label }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) =>
          onChange(Math.min(last, Math.max(0, value + (event.nativeEvent.actionName === 'increment' ? 1 : -1))))
        }
        focusable
        tabIndex={0}
        testID="range-slider"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event: GestureResponderEvent) => {
          // The track is the target here (its insides take no touches), so this gives the track's left edge on the page.
          left.current = event.nativeEvent.pageX - event.nativeEvent.locationX;
          pick(event.nativeEvent.pageX);
        }}
        onResponderMove={(event: GestureResponderEvent) => pick(event.nativeEvent.pageX)}
        {...(keys as object)}
        style={styles.slider}>
        <View pointerEvents="none" style={styles.line} />
        <View pointerEvents="none" style={[styles.fill, { width: position + knobSize / 2 }]} />
        {ranges.map((range, index) => (
          <View
            key={range.key}
            pointerEvents="none"
            style={[
              styles.dot,
              { left: width > 0 ? (index / last) * (width - knobSize) + knobSize / 2 - 3 : 0 },
              index <= value && styles.dotOn,
            ]}
          />
        ))}
        <View pointerEvents="none" style={[styles.knob, { left: position }]} />
      </View>
      <View style={shared.wrapRow}>
        {ranges.map((range, index) => (
          <Chip
            key={range.key}
            label={range.short}
            accessibilityLabel={range.label}
            on={index === value}
            testID={`range-${range.key}`}
            onPress={() => onChange(index)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  slider: { height: touchTarget, justifyContent: 'center', cursor: 'pointer' },
  line: { position: 'absolute', left: knobSize / 2, right: knobSize / 2, height: 4, borderRadius: 2, backgroundColor: colors.line },
  fill: { position: 'absolute', left: 0, height: 4, borderRadius: 2, backgroundColor: colors.accent },
  dot: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textMuted },
  dotOn: { backgroundColor: colors.onAccent },
  knob: {
    position: 'absolute',
    width: knobSize,
    height: knobSize,
    borderRadius: knobSize / 2,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.text,
  },
});
