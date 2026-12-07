/**
 * Screen 3, Home (GYM-05). Slices 1 and 2: the search box (in the top bar on tablet and computer), the goal tag,
 * the Today card and the nine muscle group tiles. The banner ad, Favorites, Recent workouts and Last session come in later slices.
 */

import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { MuscleGroups } from '@/home/muscle-groups';
import { NextBar } from '@/home/next-bar';
import { SearchBox } from '@/home/search-box';
import { TodayCard } from '@/home/today-card';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSession } from '@/state/session';
import { screens } from '@/shell/routes';

/** Side by side (tiles left, Today card right) only when the screen is wide enough for both. */
const sideBySideFrom = 760;

export default function Screen() {
  const size = useScreenSize();
  const session = useSession();
  const wide = size !== 'phone';
  const [width, setWidth] = useState(0);
  const sideBySide = wide && width >= sideBySideFrom;

  return (
    <View
      style={styles.root}
      testID={`screen-${screens.home.number}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <ScrollView contentContainerStyle={[styles.body, wide && styles.bodyWide]}>
        {sideBySide ? (
          <View style={styles.columns}>
            <View style={styles.main}>
              <MuscleGroups maxColumns={3} />
            </View>
            <View style={[styles.side, { width: width < 1000 ? 320 : 360 }]}>
              <TodayCard />
            </View>
          </View>
        ) : (
          <View style={styles.stack}>
            {size === 'phone' ? <SearchBox /> : null}
            <TodayCard />
            <MuscleGroups maxColumns={wide ? 3 : 2} />
          </View>
        )}
      </ScrollView>
      <View style={[styles.barSlot, wide && styles.barSlotWide]} pointerEvents="box-none">
        {/* While something is typed in the search box, its results use the space the bar takes. */}
        {session.searchText.trim() === '' ? <NextBar /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: spacing.lg, paddingBottom: 190 },
  bodyWide: { padding: spacing.xl, paddingBottom: 150 },
  stack: { gap: spacing.xl },
  columns: { flexDirection: 'row', gap: spacing.xl, alignItems: 'flex-start' },
  main: { flex: 1, minWidth: 0 },
  side: { flexShrink: 0 },
  barSlot: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md },
  barSlotWide: { left: spacing.xl, right: spacing.xl, bottom: spacing.xl },
});
