import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { colors, layout, radius, spacing, touchTarget, type } from '@/constants/theme';
import { usePlanState } from '@/plan/plan-store';
import { useSession } from '@/state/session';

import { useGoTo, useOpenMenuLine } from './navigate';
import {
  mainButtons,
  menuLines,
  pathForMainButton,
  planLineLabel,
  type MainButton,
  type MainPlace,
  type MenuLine,
} from './routes';

/** One of the five main buttons, drawn stacked (bar, rail) or in a row (side menu). */
export function MainNavButton({
  button,
  active,
  direction,
}: {
  button: MainButton;
  active: boolean;
  direction: 'stacked' | 'row';
}) {
  const { workoutInProgress } = useSession();
  const goTo = useGoTo();
  const tint = active ? colors.accent : direction === 'row' ? colors.text : colors.textMuted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={button.label}
      aria-current={active ? 'page' : undefined}
      testID={`main-${button.place}`}
      onPress={() => goTo(pathForMainButton(button, workoutInProgress))}
      style={({ pressed }) => [
        direction === 'stacked' ? styles.stacked : [styles.row, styles.rowCompact],
        active && direction === 'row' && styles.rowActive,
        pressed && styles.pressed,
      ]}>
      <Icon name={button.icon} size={direction === 'stacked' ? 24 : 22} color={tint} />
      <Text
        numberOfLines={1}
        style={[direction === 'stacked' ? styles.stackedLabel : styles.rowLabel, { color: tint }]}>
        {button.label}
      </Text>
    </Pressable>
  );
}

export function MainNavButtons({
  active,
  direction,
}: {
  active?: MainPlace;
  direction: 'stacked' | 'row';
}) {
  return (
    <>
      {mainButtons.map((button) => (
        <MainNavButton
          key={button.place}
          button={button}
          active={button.place === active}
          direction={direction}
        />
      ))}
    </>
  );
}

/** The Menu lines, shared by the slide-in Menu and the computer side menu. */
export function MenuLines({
  where,
  only,
  activePath,
}: {
  where: 'menu' | 'sideMenu';
  /** The side menu draws the plan line first, above the main buttons, and the rest below them. */
  only?: 'plan' | 'rest';
  activePath?: string;
}) {
  const { plan, isDeveloper } = useSession();
  // Which Pro plan comes from Go Pro's store (GYM-75): "Pro, monthly" or "Pro, yearly".
  const { proKind } = usePlanState();
  const openLine = useOpenMenuLine();
  const lines = menuLines.filter(
    (line) =>
      (!line.developerOnly || isDeveloper) &&
      !(where === 'sideMenu' && line.hideInSideMenu) &&
      (only === undefined || (only === 'plan') === Boolean(line.planLine))
  );
  return (
    <>
      {lines.map((line) => (
        <MenuLineButton
          key={line.key}
          line={line}
          label={line.planLine ? planLineLabel(plan, proKind) : line.label}
          active={where === 'sideMenu' && !line.planLine && isLineActive(line, activePath)}
          compact={where === 'sideMenu'}
          onPress={() => openLine(line)}
        />
      ))}
    </>
  );
}

/** Only lines with a place of their own are highlighted, so two lines never light up together. */
const highlightable = new Set(['profile', 'workout-settings', 'stats', 'developer']);

function isLineActive(line: MenuLine, activePath?: string) {
  return highlightable.has(line.key) && line.path === activePath;
}

function MenuLineButton({
  line,
  label,
  active,
  compact,
  onPress,
}: {
  line: MenuLine;
  label: string;
  active: boolean;
  /** Tighter rows for the computer side menu, where a mouse is used. */
  compact: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-current={active ? 'page' : undefined}
      testID={`line-${line.key}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        compact && styles.rowCompact,
        line.planLine && styles.planLine,
        active && styles.rowActive,
        pressed && styles.pressed,
      ]}>
      <Icon
        name={line.icon}
        size={20}
        color={line.planLine || active ? colors.accent : colors.textMuted}
      />
      <Text numberOfLines={1} style={[styles.rowLabel, active && { color: colors.accent }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  stacked: {
    flex: 1,
    minHeight: layout.bottomBarHeight,
    minWidth: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  stackedLabel: { ...type.label, fontSize: 11 },
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  // Tighter padding for a mouse, but still 44 px tall (touch screens on computers).
  rowCompact: { minHeight: touchTarget },
  rowActive: { backgroundColor: colors.accentSoft },
  rowLabel: { ...type.bodyBold, flex: 1 },
  planLine: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
    marginBottom: spacing.sm,
  },
  pressed: { opacity: 0.7 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: spacing.md },
});
