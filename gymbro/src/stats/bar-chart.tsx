/**
 * The Stats charts (GYM-65, GYM-84, GYM-10.2): bars, with an optional line on top, drawn with plain views.
 * The line (reps) has its own band above the bars, with its value over each dot, so it never sits on a bar's value label.
 * Each bar carries its own spoken label, and the whole chart a one line summary for screen readers.
 * Optional (GYM-61.2): today's bar orange and the others grey, a note above the bars (not enough history yet),
 * and other words when there is nothing to show.
 */

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing, type } from '@/constants/theme';

export type Bar = {
  key: string;
  label: string;
  value: number;
  /** Shown above the bar. */
  valueText: string;
  /** The line on top (reps), when the chart has one. */
  line?: number;
  /** What a screen reader says for this bar. */
  spoken: string;
  /** Set on any bar to mark today's bar(s) orange and draw the rest grey (GYM-61.2). */
  highlight?: boolean;
};

const HEIGHT = 150;
const DOT = 8;
/** The band above the bars where the reps line is drawn: its value label, then the dot. */
const LINE_BAND = 52;
const LINE_TOP = 22;
const LINE_BOTTOM = LINE_BAND - 8;

export function BarChart({
  title,
  bars,
  barLegend,
  lineLegend,
  summary,
  testID,
  framed = true,
  note,
  emptyText = 'Nothing logged in this range.',
}: {
  title: string;
  bars: Bar[];
  barLegend: string;
  lineLegend?: string;
  summary: string;
  testID: string;
  /** False inside another card (the Exercise page's Your stats): no border, padding or background of its own. */
  framed?: boolean;
  /** A line above the bars, such as "Do this exercise again to see your progress" (GYM-61.2). */
  note?: string;
  /** What shows when there are no bars. */
  emptyText?: string;
}) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  const lineMax = Math.max(1, ...bars.map((bar) => bar.line ?? 0));
  const hasLine = !!lineLegend && bars.some((bar) => bar.line !== undefined);
  const marking = bars.some((bar) => bar.highlight !== undefined);
  const column = bars.length ? width / bars.length : 0;
  const points = hasLine
    ? bars.map((bar, index) => ({ x: column * (index + 0.5), y: LINE_BOTTOM - ((bar.line ?? 0) / lineMax) * (LINE_BOTTOM - LINE_TOP), value: bar.line ?? 0 }))
    : [];

  return (
    <View style={framed ? styles.card : styles.bare} testID={testID}>
      <Text accessibilityRole="header" style={type.heading}>
        {title}
      </Text>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.legendBar} />
          <Text style={[type.small, styles.legendText]}>{barLegend}</Text>
        </View>
        {hasLine ? (
          <View style={styles.legendItem}>
            <View style={styles.legendLine} />
            <Text style={[type.small, styles.legendText]}>{lineLegend}</Text>
          </View>
        ) : null}
      </View>
      {note ? (
        <Text style={[type.bodyBold, styles.note]} testID={`${testID}-note`}>
          {note}
        </Text>
      ) : null}
      {bars.length === 0 ? (
        <Text style={type.small} testID={`${testID}-empty`}>
          {emptyText}
        </Text>
      ) : (
        <View accessible accessibilityLabel={summary} role="img" aria-label={summary}>
          {hasLine ? (
            <View style={styles.lineBand} testID={`${testID}-line-band`} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
              {width > 0
              ? points.slice(1).map((point, index) => {
                  const from = points[index];
                  const dx = point.x - from.x;
                  const dy = point.y - from.y;
                  const length = Math.sqrt(dx * dx + dy * dy);
                  const angle = Math.atan2(dy, dx);
                  return (
                    <View
                      key={`seg-${index}`}
                      pointerEvents="none"
                      style={[
                        styles.segment,
                        { width: length, left: (from.x + point.x) / 2 - length / 2, top: (from.y + point.y) / 2 - 1, transform: [{ rotate: `${angle}rad` }] },
                      ]}
                    />
                  );
                })
              : null}
              {width > 0
                ? points.map((point, index) => (
                    <View key={`dot-${index}`} pointerEvents="none">
                      <Text
                        numberOfLines={1}
                        testID={`${testID}-dot-label`}
                        style={[styles.dotLabel, { left: point.x - column / 2, width: column, top: point.y - DOT / 2 - 16 }]}>
                        {point.value.toLocaleString('en-US', { maximumFractionDigits: 1 })}
                      </Text>
                      <View testID={`${testID}-dot`} style={[styles.dot, { left: point.x - DOT / 2, top: point.y - DOT / 2 }]} />
                    </View>
                  ))
                : null}
            </View>
          ) : null}
          <View style={styles.plot}>
            {bars.map((bar) => (
              <View key={bar.key} style={styles.column} testID={`${testID}-bar`} aria-label={bar.spoken}>
                <Text numberOfLines={1} style={styles.value} testID={`${testID}-value`}>
                  {bar.valueText}
                </Text>
                <View
                  testID={marking && bar.highlight ? `${testID}-bar-today` : undefined}
                  style={[styles.bar, marking && !bar.highlight && styles.barOther, { height: Math.max(2, (bar.value / max) * (HEIGHT - 28)) }]}
                />
              </View>
            ))}
          </View>
          <View style={styles.labels}>
            {bars.map((bar) => (
              <Text key={bar.key} numberOfLines={2} style={styles.label}>
                {bar.label}
              </Text>
            ))}
          </View>
        </View>
      )}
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
  bare: { gap: spacing.sm },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1, minWidth: 0 },
  legendText: { flexShrink: 1 },
  legendBar: { width: 12, height: 12, borderRadius: 2, backgroundColor: colors.accent },
  legendLine: { width: 16, height: 2, backgroundColor: colors.text },
  lineBand: { height: LINE_BAND },
  plot: { height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: colors.line },
  column: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'flex-end', gap: 2, paddingHorizontal: 3 },
  value: { fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.textMuted, maxWidth: '100%' },
  bar: { width: '70%', maxWidth: 48, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.accent },
  barOther: { backgroundColor: colors.textMuted },
  note: { color: colors.accent },
  segment: { position: 'absolute', height: 2, backgroundColor: colors.text },
  dotLabel: { position: 'absolute', textAlign: 'center', fontFamily: fonts.bodySemiBold, fontSize: 11, lineHeight: 14, color: colors.text },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.text, borderWidth: 1, borderColor: colors.background },
  labels: { flexDirection: 'row', paddingTop: spacing.xs },
  label: { flex: 1, minWidth: 0, textAlign: 'center', fontFamily: fonts.body, fontSize: 11, color: colors.textMuted, paddingHorizontal: 2 },
});
