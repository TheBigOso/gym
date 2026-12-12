/**
 * Screen 3, Home (GYM-05). Slices 1 to 3B: the search box (in the top bar on tablet and computer), the goal tag,
 * the Today card (with the Unfinished workout card), the nine muscle group tiles, the banner ad,
 * Favorites, Recent workouts, Last session and the Pro ends card.
 * GYM-280 (Ryan, 2026-12-11): the order is the week calendar (with the last two days), the muscle groups, then the
 * picked day's workout ("Friday, December 11 · Shoulders, Chest"), then favorites and recents.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { MuscleGroups } from '@/home/muscle-groups';
import { BannerAd } from '@/home/banner-ad';
import { Favorites, RecentWorkouts } from '@/home/exercise-lists';
import { LastSession } from '@/home/last-session';
import { NextBar } from '@/home/next-bar';
import { NotTrainedCard } from '@/home/not-trained-card';
import { ProEndsCard } from '@/home/pro-ends-card';
import { SearchBox } from '@/home/search-box';
import { TodayCard } from '@/home/today-card';
import { PickedDay, useWeek, WeekStrip } from '@/home/week-strip';
import { useScreenSize } from '@/hooks/use-screen-size';
import { setSession, useSession } from '@/state/session';
import { screens } from '@/shell/routes';

/** Side by side (tiles left, Today card right) only when the screen is wide enough for both. */
const sideBySideFrom = 760;

export default function Screen() {
  const size = useScreenSize();
  const session = useSession();
  // Leaving Home empties the search box, so coming back shows the normal Home.
  useFocusEffect(
    useCallback(() => () => setSession({ searchText: '' }), [])
  );
  const wide = size !== 'phone';
  const [width, setWidth] = useState(0);
  const sideBySide = wide && width >= sideBySideFrom;
  const week = useWeek();

  return (
    <View
      style={styles.root}
      testID={`screen-${screens.home.number}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <ScrollView contentContainerStyle={[styles.body, wide && styles.bodyWide]}>
        {sideBySide ? (
          <View style={styles.columns}>
            <View style={styles.main}>
              <WeekStrip week={week} style={styles.stripAbove} />
              <MuscleGroups maxColumns={3} />
              <View style={styles.dayBelow}>
                <PickedDay week={week} />
              </View>
              <Lists />
            </View>
            <View style={[styles.side, { width: width < 1000 ? 320 : 360 }]}>
              <TodayCard />
            </View>
          </View>
        ) : (
          <View style={styles.stack}>
            {size === 'phone' ? <SearchBox /> : null}
            <WeekStrip week={week} />
            <MuscleGroups maxColumns={wide ? 3 : 2} />
            <PickedDay week={week} />
            <TodayCard />
            <Lists />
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

/** Under the tiles: the banner ad, Not trained lately (GYM-906), Favorites, Recent workouts, Last session and the Pro ends card. */
function Lists() {
  return (
    <View style={styles.lists}>
      <BannerAd />
      <NotTrainedCard />
      <Favorites />
      <RecentWorkouts />
      <LastSession />
      <ProEndsCard />
    </View>
  );
}

const styles = StyleSheet.create({
  lists: { gap: spacing.xl, marginTop: spacing.xl },
  root: { flex: 1 },
  body: { padding: spacing.lg, paddingBottom: 190 },
  bodyWide: { padding: spacing.xl, paddingBottom: 190 },
  stack: { gap: spacing.xl },
  columns: { flexDirection: 'row', gap: spacing.xl, alignItems: 'flex-start' },
  main: { flex: 1, minWidth: 0 },
  stripAbove: { marginBottom: spacing.xl },
  dayBelow: { marginTop: spacing.xl },
  side: { flexShrink: 0 },
  barSlot: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md },
  barSlotWide: { left: spacing.xl, right: spacing.xl, bottom: spacing.xl },
});
