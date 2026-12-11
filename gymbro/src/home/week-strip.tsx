/**
 * The week strip at the top of Home (GYM-272, mockup A, picked by Ryan on 2026-12-11).
 * Seven days, Monday first. Today has an orange ring, the day tapped a white ring, a day with a finished workout an
 * orange dot, days still to come are grey. The arrows (or a swipe) page one week at a time, back as far as the
 * history goes and never past this week. Tapping a day shows its workout below; tapping the title opens the
 * Workout history calendar (mockup C).
 */

import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icon';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { useGoTo } from '@/shell/navigate';
import { screens } from '@/shell/routes';

import {
  countOn,
  daysFrom,
  earliestOffset,
  longDay,
  newestTrained,
  weekCountText,
  weekDays,
  weekdayHeads,
  weekdayName,
  weekStartFor,
  weekTitle,
} from './calendar';
import { cardStyle, DayDetail, dayGroups, ForwardIcon, useWorkoutDays } from './day-workouts';

export type DayMark = 'dot' | 'fill';

/**
 * One day of a calendar. `mark` 'dot' puts an orange dot under a trained day (the week strip); 'fill' fills its
 * circle orange (the month calendar).
 */
export function DayCell({
  day,
  today,
  trained,
  selected,
  mark,
  testID,
  count,
  onPress,
}: {
  day: string;
  today: string;
  trained: boolean;
  selected: boolean;
  mark: DayMark;
  testID: string;
  count: number;
  onPress: () => void;
}) {
  const future = daysFrom(day, today) < 0;
  const isToday = day === today;
  const filled = mark === 'fill' && trained;
  const what = future ? 'still to come' : count === 0 ? 'rest day' : count === 1 ? '1 workout' : `${count} workouts`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${longDay(day, today)}${isToday ? ', today' : ''}, ${what}`}
      accessibilityState={{ selected, disabled: future }}
      disabled={future}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [cellStyles.cell, pressed && cellStyles.pressed]}>
      <View
        style={[
          cellStyles.circle,
          filled && cellStyles.filled,
          selected && !filled && cellStyles.selectedFill,
          isToday && cellStyles.todayRing,
          selected && !isToday && cellStyles.selectedRing,
        ]}>
        <Text style={[cellStyles.number, future && cellStyles.future, filled && cellStyles.onFill]}>{Number(day.slice(8))}</Text>
      </View>
      {mark === 'dot' ? <View style={[cellStyles.dot, trained && cellStyles.dotOn]} testID={trained ? `${testID}-dot` : undefined} /> : null}
    </Pressable>
  );
}

export function WeekStrip({ style }: { style?: StyleProp<ViewStyle> }) {
  const { today, units, days } = useWorkoutDays();
  const goTo = useGoTo();
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const earliest = earliestOffset(days, today);
  const keys = weekDays(weekStartFor(today, offset));
  const visible = keys.filter((key) => daysFrom(key, today) >= 0);
  // The day tapped, else the newest day trained this week, else today (this week) or the last day (a past week).
  const selected = picked && keys.includes(picked) ? picked : (newestTrained(days, keys, today) ?? visible[visible.length - 1]);
  const count = countOn(days, keys);
  const last = newestTrained(days, keys, today);
  const lastGroups = last ? dayGroups(days.get(last) ?? []) : '';

  const canBack = offset > earliest;
  const canForward = offset < 0;
  const page = (step: number) => {
    const next = Math.min(0, Math.max(earliest, offset + step));
    if (next === offset) return;
    setOffset(next);
    setPicked(null);
  };

  // A sideways swipe over the days pages too: right for the week before, left for the week after.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (event: GestureResponderEvent) => {
    touch.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
  };
  const onTouchEnd = (event: GestureResponderEvent) => {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const dx = event.nativeEvent.pageX - from.x;
    const dy = event.nativeEvent.pageY - from.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 2) return;
    page(dx > 0 ? -1 : 1);
  };

  return (
    <View style={[styles.wrap, style]} testID="week-calendar">
      <View style={styles.card} testID="week-strip">
        <View style={styles.head}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Week before"
            accessibilityState={{ disabled: !canBack }}
            disabled={!canBack}
            testID="week-prev"
            onPress={() => page(-1)}
            style={({ pressed }) => [styles.arrow, !canBack && styles.off, pressed && styles.pressed]}>
            <Icon name="back" size={22} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${weekTitle(today, offset)}. Open workout history`}
            testID="week-title"
            onPress={() => goTo(`${screens.history.path}?day=${selected}`)}
            style={({ pressed }) => [styles.titleButton, pressed && styles.pressed]}>
            <Text style={styles.title} numberOfLines={1} testID="week-title-text">
              {weekTitle(today, offset)}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Week after"
            accessibilityState={{ disabled: !canForward }}
            disabled={!canForward}
            testID="week-next"
            onPress={() => page(1)}
            style={({ pressed }) => [styles.arrow, !canForward && styles.off, pressed && styles.pressed]}>
            <ForwardIcon size={22} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.row} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {keys.map((key, index) => (
            <View key={key} style={styles.column}>
              <Text style={type.label}>{weekdayHeads()[index]}</Text>
              <DayCell
                day={key}
                today={today}
                trained={days.has(key)}
                count={days.get(key)?.length ?? 0}
                selected={key === selected}
                mark="dot"
                testID={`week-day-${index}`}
                onPress={() => setPicked(key)}
              />
            </View>
          ))}
        </View>
        <Text style={styles.summary} numberOfLines={2} testID="week-summary">
          {weekCountText(count, offset)}
          {last ? ` · last: ${weekdayName(last)}${lastGroups ? `, ${lastGroups}` : ''}` : ''}
        </Text>
      </View>
      {selected ? <DayDetail day={selected} today={today} workouts={days.get(selected) ?? []} units={units} /> : null}
    </View>
  );
}

const cellStyles = StyleSheet.create({
  cell: { minWidth: touchTarget, minHeight: touchTarget + 10, alignItems: 'center', justifyContent: 'center', gap: 4 },
  pressed: { opacity: 0.7 },
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  filled: { backgroundColor: colors.accent },
  selectedFill: { backgroundColor: colors.surfaceRaised },
  todayRing: { borderColor: colors.accent },
  selectedRing: { borderColor: colors.text },
  number: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.text },
  future: { color: '#5E5E5E' },
  // Lettering on orange is white and bold (look decided in CLAUDE.md and the GYM-272 mockups).
  onFill: { color: colors.text, fontFamily: fonts.bodyBold },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'transparent' },
  dotOn: { backgroundColor: colors.accent },
});

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  card: { ...cardStyle, paddingHorizontal: spacing.sm, paddingVertical: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  off: { opacity: 0.25 },
  pressed: { opacity: 0.7 },
  titleButton: { flex: 1, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.textMuted },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  column: { flex: 1, alignItems: 'center', gap: spacing.xs },
  summary: { ...type.small, textAlign: 'center', paddingHorizontal: spacing.sm },
});
