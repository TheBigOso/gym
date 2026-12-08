/**
 * The Stats charts (GYM-65, GYM-84, GYM-10.2): bars, with an optional line on top, drawn with plain views.
 * Each bar carries its own spoken label, and the whole chart a one line summary for screen readers.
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
};

const HEIGHT = 150;
const DOT = 8;

export function BarChart({
  title,
  bars,
  barLegend,
  lineLegend,
  summary,
  testID,
}: {
  title: string;
  bars: Bar[];
  barLegend: string;
  lineLegend?: string;
  summary: string;
  testID: string;
}) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  const lineMax = Math.max(1, ...bars.map((bar) => bar.line ?? 0));
  const hasLine = !!lineLegend && bars.some((bar) => bar.line !== undefined);
  const column = bars.length ? width / bars.length : 0;
  const points = hasLine
    ? bars.map((bar, index) => ({ x: column * (index + 0.5), y: HEIGHT - ((bar.line ?? 0) / lineMax) * (HEIGHT - 28) - 14 }))
    : [];

  return (
    <View style={styles.card} testID={testID}>
      <Text accessibilityRole="header" style={type.heading}>
        {title}
      </Text>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.legendBar} />
          <Text style={type.small}>{barLegend}</Text>
        </View>
        {hasLine ? (
          <View style={styles.legendItem}>
            <View style={styles.legendLine} />
            <Text style={type.small}>{lineLegend}</Text>
          </View>
        ) : null}
      </View>
      {bars.length === 0 ? (
        <Text style={type.small} testID={`${testID}-empty`}>
          Nothing logged in this range.
        </Text>
      ) : (
        <View accessible accessibilityLabel={summary} role="img" aria-label={summary}>
          <View style={styles.plot} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
            {bars.map((bar) => (
              <View key={bar.key} style={styles.column} testID={`${testID}-bar`} aria-label={bar.spoken}>
                <Text numberOfLines={1} style={styles.value}>
                  {bar.valueText}
                </Text>
                <View style={[styles.bar, { height: Math.max(2, (bar.value / max) * (HEIGHT - 28)) }]} />
              </View>
            ))}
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
                  <View key={`dot-${index}`} pointerEvents="none" testID={`${testID}-dot`} style={[styles.dot, { left: point.x - DOT / 2, top: point.y - DOT / 2 }]} />
                ))
              : null}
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
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendBar: { width: 12, height: 12, borderRadius: 2, backgroundColor: colors.accent },
  legendLine: { width: 16, height: 2, backgroundColor: colors.text },
  plot: { height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: colors.line },
  column: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'flex-end', gap: 2, paddingHorizontal: 3 },
  value: { fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.textMuted, maxWidth: '100%' },
  bar: { width: '70%', maxWidth: 48, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.accent },
  segment: { position: 'absolute', height: 2, backgroundColor: colors.text },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.text, borderWidth: 1, borderColor: colors.background },
  labels: { flexDirection: 'row', paddingTop: spacing.xs },
  label: { flex: 1, minWidth: 0, textAlign: 'center', fontFamily: fonts.body, fontSize: 11, color: colors.textMuted, paddingHorizontal: 2 },
});
