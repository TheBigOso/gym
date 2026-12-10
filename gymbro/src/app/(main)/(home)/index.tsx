/**
 * Screen 3, Home (GYM-05, GYM-254). Top to bottom in order of importance: the search box (in the top bar on tablet
 * and computer), the Today card with the one main action (Start workout, or Resume and Stop workout, GYM-92),
 * the nine muscle group tiles and the banner ad, then Recent workouts, Saved workouts and Favorites, then the small
 * Last session glance and the Pro ends card. A brand new person (no history) gets the first workout card in place
 * of the empty lists.
 *
 * Wider screens use the width (GYM-254): from 640 wide the Today card puts its buttons beside its words, the tiles
 * take more columns and the lists sit in two columns; from 1100 wide Recent workouts sits beside the tiles and
 * Saved workouts, Favorites and Last session share one row under them.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { MuscleGroups } from '@/home/muscle-groups';
import { BannerAd } from '@/home/banner-ad';
import { Favorites, RecentWorkouts, SavedOnHome } from '@/home/exercise-lists';
import { LastSession } from '@/home/last-session';
import { NextBar } from '@/home/next-bar';
import { ProEndsCard } from '@/home/pro-ends-card';
import { SearchBox } from '@/home/search-box';
import { TodayCard } from '@/home/today-card';
import { WelcomeCard } from '@/home/welcome-card';
import { useSaved } from '@/pick/saved/saved-store';
import { useScreenSize } from '@/hooks/use-screen-size';
import { setSession, useSession } from '@/state/session';
import { screens } from '@/shell/routes';

/** From this content width the Today card lays out in a row and the lists take two columns. */
const twoColumnsFrom = 640;
/** From this content width Recent workouts sits beside the tiles. */
const besideTilesFrom = 1100;
/** Room under the content for the Next bar that floats over the bottom of Home. */
const nextBarRoom = 192;
/** The right column beside the tiles on a computer. */
const sideWidth = 400;

export default function Screen() {
  const size = useScreenSize();
  const session = useSession();
  const saved = useSaved();
  // Leaving Home empties the search box, so coming back shows the normal Home.
  useFocusEffect(
    useCallback(() => () => setSession({ searchText: '' }), [])
  );
  const [width, setWidth] = useState(0);
  const wide = size !== 'phone';
  const twoColumns = wide && width >= twoColumnsFrom;
  const besideTiles = wide && width >= besideTilesFrom;

  // A brand new person: no history, so no recent workouts, no last session and (usually) nothing starred or saved.
  const isNew = session.history.length === 0;
  const hasSaved = saved.saved.length > 0 || saved.coachWorkout !== null;
  const showFavorites = !isNew || session.starredExercises.length > 0;
  const showSaved = !isNew || hasSaved;

  const tiles = (
    <View style={styles.tiles}>
      <MuscleGroups maxColumns={twoColumns ? 5 : wide ? 3 : 2} />
      {/* The banner's place is straight after the muscle groups (GYM-42). */}
      <BannerAd />
    </View>
  );
  const recent = isNew ? <WelcomeCard /> : <RecentWorkouts />;
  const saves = showSaved ? <SavedOnHome /> : null;
  const favorites = showFavorites ? <Favorites /> : null;
  const glance = (
    <>
      <LastSession />
      <ProEndsCard />
    </>
  );

  let body: ReactNode;
  if (besideTiles) {
    body = (
      <>
        <View style={styles.row}>
          <View style={styles.main}>{tiles}</View>
          <View style={styles.side}>{recent}</View>
        </View>
        <View style={styles.row}>
          {saves ? <View style={styles.third}>{saves}</View> : null}
          {favorites ? <View style={styles.third}>{favorites}</View> : null}
          <View style={styles.third}>{glance}</View>
        </View>
      </>
    );
  } else if (twoColumns && isNew) {
    // A new person: the first workout card takes the full width, so no half-empty row.
    body = (
      <>
        {tiles}
        {recent}
        {saves || favorites ? (
          <View style={styles.row}>
            {saves ? <View style={styles.half}>{saves}</View> : null}
            {favorites ? <View style={styles.half}>{favorites}</View> : null}
          </View>
        ) : null}
        {glance}
      </>
    );
  } else if (twoColumns) {
    body = (
      <>
        {tiles}
        <View style={styles.row}>
          <View style={styles.half}>{recent}</View>
          <View style={styles.half}>
            {saves}
            {favorites}
            {glance}
          </View>
        </View>
      </>
    );
  } else {
    body = (
      <>
        {tiles}
        {recent}
        {saves}
        {favorites}
        {glance}
      </>
    );
  }

  return (
    <View
      style={styles.root}
      testID={`screen-${screens.home.number}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <ScrollView contentContainerStyle={[styles.body, wide && styles.bodyWide]}>
        <View style={styles.stack}>
          {size === 'phone' ? <SearchBox /> : null}
          <TodayCard wide={twoColumns} />
          {body}
        </View>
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
  body: { padding: spacing.lg, paddingBottom: nextBarRoom },
  bodyWide: { padding: spacing.xl, paddingBottom: nextBarRoom },
  // Sections are spaced by one step (32); things inside a section by smaller ones.
  stack: { gap: spacing.xxl },
  tiles: { gap: spacing.xl },
  row: { flexDirection: 'row', gap: spacing.xl, alignItems: 'flex-start' },
  main: { flex: 1, minWidth: 0 },
  side: { width: sideWidth, flexShrink: 0 },
  half: { flex: 1, minWidth: 0, gap: spacing.xxl },
  third: { flex: 1, minWidth: 0, gap: spacing.xl },
  barSlot: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
  barSlotWide: { left: spacing.xl, right: spacing.xl, bottom: spacing.xl },
});
