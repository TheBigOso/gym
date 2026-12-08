/**
 * The time range (GYM-65, GYM-68): a slider with eleven stops from 1 day to 5 years, and a button for each stop.
 * Slide it, tap a stop, or use the arrow keys. It opens on 90 days.
 */

import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { colors, spacing, touchTarget, type } from '@/constants/theme';

import { Chip, shared } from './controls';
import { ranges } from './data';

const knobSize = 26;

export function TimeRange({ value, onChange }: { value: number; onChange: (index: number) => void }) {
  const [width, setWidth] = useState(0);
  const left = useRef(0);
  const last = ranges.length - 1;

  const pick = (x: number) => {
    if (width <= 0) return;
    const usable = width - knobSize;
    const ratio = Math.min(1, Math.max(0, (x - left.current - knobSize / 2) / usable));
    const index = Math.round(ratio * last);
    if (index !== value) onChange(index);
  };
  // The latest pick, for the window listeners of a drag in progress.
  const pickRef = useRef(pick);
  useEffect(() => {
    pickRef.current = pick;
  });

  /**
   * On the web a drag is followed on the whole window, so letting go outside the track ends it cleanly
   * and the next drag starts fresh. On a phone the responder system does the same.
   */
  const drag =
    Platform.OS === 'web'
      ? {
          onPointerDown: (event: { clientX: number; button?: number; currentTarget: unknown; preventDefault: () => void }) => {
            if (event.button !== undefined && event.button !== 0) return;
            event.preventDefault();
            const element = event.currentTarget as HTMLElement;
            left.current = element.getBoundingClientRect().left;
            pickRef.current(event.clientX);
            const move = (e: PointerEvent) => pickRef.current(e.clientX);
            const end = () => {
              window.removeEventListener('pointermove', move);
              window.removeEventListener('pointerup', end);
              window.removeEventListener('pointercancel', end);
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', end);
            window.addEventListener('pointercancel', end);
          },
        }
      : {
          onStartShouldSetResponder: () => true,
          onMoveShouldSetResponder: () => true,
          onResponderTerminationRequest: () => false,
          onResponderGrant: (event: GestureResponderEvent) => {
            // The track is the target here (its insides take no touches), so this gives the track's left edge.
            left.current = event.nativeEvent.pageX - event.nativeEvent.locationX;
            pick(event.nativeEvent.pageX);
          },
          onResponderMove: (event: GestureResponderEvent) => pick(event.nativeEvent.pageX),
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
        {...(drag as object)}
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
  slider: { height: touchTarget, justifyContent: 'center', cursor: 'pointer', touchAction: 'none', userSelect: 'none' } as object,
  line: { position: 'absolute', left: knobSize / 2, right: knobSize / 2, height: 4, borderRadius: 2, backgroundColor: colors.line },
  fill: { position: 'absolute', left: 0, height: 4, borderRadius: 2, backgroundColor: colors.accent },
  dot: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textMuted },
  dotOn: { backgroundColor: colors.text },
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
