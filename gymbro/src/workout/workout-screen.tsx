/**
 * Screen 5, Workout (GYM-88, GYM-52, GYM-55, GYM-57, GYM-60, GYM-83, GYM-91, GYM-138, GYM-48).
 * The exercise on screen comes from today's picks (session.pickedExercises) and its sets from
 * src/state/today-workout.ts. An exercise opened from search or "How to do it" that is not in
 * today's workout is shown to view only. With no workout in progress, Start workout (or checking
 * the first set) starts one. Finish saves the workout for Stats and opens Stats.
 */

import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { colors, layout, radius, spacing, touchTarget, type } from '@/constants/theme';
import { pictureFor } from '@/exercises/top50';
import { BannerAd } from '@/home/banner-ad';
import { openCoach } from '@/coach/actions';
import { useScreenSize } from '@/hooks/use-screen-size';
import { exerciseById } from '@/pick/library';
import { StandardPanel } from '@/pick/your-workout/standard-panel';
import { setPicked, toggleStarred } from '@/pick/picks';
import { open, useGoTo, useOpenGoPro } from '@/shell/navigate';
import { PlaceholderButton } from '@/shell/placeholder';
import { screens } from '@/shell/routes';
import { setSession, useSession } from '@/state/session';
import { setsFor, setTodayWorkout, useTodayWorkout } from '@/state/today-workout';

import { clipLength, hasModel, ModelBox, startingModel, type ModelState } from './model-box';
import { Comments, Related, SuggestionBox, Videos, WhyItWorks, YourStats } from './sections';
import { LogBar } from './log-bar';
import { setsMostlyOut, type SetsPlace } from './log-bar-rules';
import { RecordMessageBox } from './record-message';
import { SaveOffline } from './save-offline';
import { noteSetChecked } from './records';
import { SetsCard } from './sets-card';
import { relatedExercises } from './stand-in';
import { exerciseName, finishWorkout, lastTime, markSwappedOut, startWorkout } from './store';
import { TodayTiles, HowTo } from './today-tiles';
import { Chip, Note, Section } from './ui';

const showTestButtons = __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1';

type Jump = 'how' | 'sets' | 'why' | 'stats' | 'related' | 'videos' | 'comments';
// In the order GYM-48 lists them (GYM-250 keeps its labels and its Easier, harder, similar chip).
const jumps: { key: Jump; label: string }[] = [
  { key: 'sets', label: 'Log sets' },
  { key: 'how', label: 'How to' },
  { key: 'videos', label: 'Videos' },
  { key: 'why', label: 'Why it works' },
  { key: 'comments', label: 'Comments' },
  { key: 'stats', label: 'Your stats' },
  { key: 'related', label: 'Easier, harder, similar' },
];

export function WorkoutScreen() {
  const session = useSession();
  const today = useTodayWorkout();
  const size = useScreenSize();
  const wide = size !== 'phone';
  const goTo = useGoTo();
  const openGoPro = useOpenGoPro();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const content = useRef<React.ComponentRef<typeof View>>(null);
  // Tablet and computer: the logger has its own side column with its own scroll (GYM-250).
  const sideScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sideContent = useRef<React.ComponentRef<typeof View>>(null);
  // Where things sit in the main scroll, for the jump chips and the pinned logger (GYM-250).
  // Kept in a ref so scrolling only renders the page again when the logger comes or goes.
  const geo = useRef<SetsPlace>({ scrollY: 0, view: 0, contentY: 0, chips: 0, setsY: 0, setsHeight: 0 });
  const [setsOut, setSetsOut] = useState(false);
  const measure = (change: Partial<SetsPlace>) => setSetsOut(setsMostlyOut(Object.assign(geo.current, change)));
  const [openRequest, setOpenRequest] = useState<{ index: number; stamp: number } | undefined>(undefined);
  const howRef = useRef<React.ComponentRef<typeof View>>(null);
  const setsRef = useRef<React.ComponentRef<typeof View>>(null);
  const whyRef = useRef<React.ComponentRef<typeof View>>(null);
  const statsRef = useRef<React.ComponentRef<typeof View>>(null);
  const relatedRef = useRef<React.ComponentRef<typeof View>>(null);
  const videosRef = useRef<React.ComponentRef<typeof View>>(null);
  const commentsRef = useRef<React.ComponentRef<typeof View>>(null);
  const [model, setModel] = useState<ModelState>(startingModel);
  const [howOpen, setHowOpen] = useState(false);
  const [gear, setGear] = useState(false);
  const [message, setMessage] = useState('');

  const picks = session.pickedExercises;
  const inProgress = session.workoutInProgress;
  const opened = session.openedExercise;
  // An exercise opened from search or How to do it that is one of today's picks simply becomes the one on screen.
  useEffect(() => {
    if (opened && picks.includes(opened)) {
      setTodayWorkout({ currentExercise: opened });
      setSession({ openedExercise: '' });
    }
  }, [opened, picks]);
  // A workout started from Home has no start time yet.
  useEffect(() => {
    if (inProgress && today.startedAt === 0) setTodayWorkout({ startedAt: Date.now() });
  }, [inProgress, today.startedAt]);
  // Viewing an exercise lasts while the screen is showing; coming back later shows the workout.
  useFocusEffect(
    useCallback(
      () => () => {
        setSession({ openedExercise: '' });
        setHowOpen(false);
      },
      []
    )
  );

  const viewing = opened && !picks.includes(opened) ? opened : '';
  const current = viewing || (picks.includes(today.currentExercise) ? today.currentExercise : picks[0] ?? '');
  // Always start at the top when switching to a different exercise, including from Home search.
  useEffect(() => {
    if (current) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [current]);
  // The stand-in clip moves while Play is on, so the controls visibly do something. A real model keeps its own time (GYM-238).
  const standIn = !hasModel(current);
  useEffect(() => {
    if (!model.playing || !standIn) return;
    const timer = setInterval(() => setModel((m) => ({ ...m, at: (m.at + (m.speed === '1x' ? 0.5 : 0.25)) % clipLength })), 500);
    return () => clearInterval(timer);
  }, [model.playing, standIn]);
  const index = picks.indexOf(current);
  const exercise = current ? exerciseById(current) : undefined;
  const name = current ? exerciseName(current) : '';
  const last = current ? lastTime(session, current, today.units) : undefined;
  const historyEntry = session.history.find((item) => item.id === current);
  const rows = current ? setsFor(current, last, today) : [];
  const starred = session.starredExercises.includes(current);

  const show = (id: string) => {
    setTodayWorkout({ currentExercise: id });
    setSession({ openedExercise: '' });
    setHowOpen(false);
    setMessage('');
    scroll.current?.scrollTo({ y: 0, animated: false });
    sideScroll.current?.scrollTo({ y: 0, animated: false });
  };
  const step = (direction: 1 | -1) => {
    if (picks.length === 0) return;
    const at = index < 0 ? 0 : (index + direction + picks.length) % picks.length;
    show(picks[at]);
  };
  // Stats reads the newest finished workout and can reopen it (reopenWorkout in src/stats/actions.ts).
  const finish = () => {
    // Every Finish here (floating Finish, the strip, Finish: see your stats) can be undone on Stats (Ryan, 2026-12-08).
    if (!finishWorkout(session, { undo: true })) return;
    open(`${screens.stats.path}?from=finish`);
  };
  const toPick = (pickStep: 'groups' | 'exercises', addGroup?: string) => {
    const change: Parameters<typeof setSession>[0] = { pickStep };
    if (addGroup && !session.selectedGroups.includes(addGroup)) change.selectedGroups = [...session.selectedGroups, addGroup];
    setSession(change);
    goTo(screens.pickExercises.path);
  };
  const jump = (key: Jump) => {
    if (key === 'how') setHowOpen(true);
    const target = { how: howRef, sets: setsRef, why: whyRef, stats: statsRef, related: relatedRef, videos: videosRef, comments: commentsRef }[key].current;
    // On tablet and computer Log sets lives in the side column, which scrolls on its own.
    const inSide = wide && key === 'sets';
    const host = inSide ? sideContent.current : content.current;
    const scroller = inSide ? sideScroll.current : scroll.current;
    if (!target || !host) return;
    // The chips stay pinned at the top of the main scroll, so a section lands just under them.
    const offset = inSide ? spacing.sm : spacing.sm + geo.current.chips - geo.current.contentY;
    // Wait a frame so an opening How to do it bar has its height.
    requestAnimationFrame(() =>
      target.measureLayout(
        host,
        (_x: number, y: number) => scroller?.scrollTo({ y: Math.max(0, y - offset), animated: true }),
        () => {}
      )
    );
  };
  // The pinned logger's set line: back to Sets and reps with that set open to change it.
  const openSet = (setIndex: number) => {
    setOpenRequest((before) => ({ index: setIndex, stamp: (before?.stamp ?? 0) + 1 }));
    jump('sets');
  };
  const addToToday = (id: string): boolean => {
    if (picks.includes(id)) return false;
    setPicked([...picks, id]);
    return true;
  };
  // The chosen exercise takes the place of the one on screen. Sets logged on the old one stay in today's record.
  const swapIn = (id: string) => {
    if (index < 0 || id === current) return;
    const next = picks.filter((item) => item !== id);
    next[next.indexOf(current)] = id;
    markSwappedOut(current);
    setPicked(next);
    setTodayWorkout({ currentExercise: id });
  };

  const doneCounts: Record<string, string> = {};
  const names: Record<string, string> = {};
  for (const id of picks) {
    const list = setsFor(id, lastTime(session, id, today.units), today);
    names[id] = exerciseName(id);
    doneCounts[id] = `${list.filter((row) => row.done).length} of ${list.length} sets done`;
  }

  if (!current) {
    return (
      <View style={styles.root} testID={`screen-${screens.workout.number}`}>
        <ScrollView contentContainerStyle={[styles.body, wide && styles.bodyWide]}>
          <Section title={inProgress ? 'Workout in progress' : 'Nothing picked for today yet'} testID="workout-empty">
            <Text style={type.body}>Pick today&apos;s exercises to see them here, with their sets and reps.</Text>
            <Button label="Pick today's exercises" variant="primary" testID="empty-pick" onPress={() => toPick('groups')} />
            {inProgress ? <Button label="Finish workout" variant="secondary" testID="empty-finish" onPress={finish} /> : null}
          </Section>
          <TestButtons />
        </ScrollView>
      </View>
    );
  }

  const strip = (
    <View style={styles.strip} testID="workout-strip">
      {viewing ? (
        <Text style={[type.bodyBold, styles.stripCount]} testID="strip-viewing">
          Viewing, not in today&apos;s workout
        </Text>
      ) : (
        <View style={styles.stripCount}>
          <Text style={type.bodyBold} testID="strip-count">
            Exercise {index + 1} of {picks.length}
          </Text>
          <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {picks.map((id, i) => (
              <View key={id} style={[styles.dot, i === index && styles.dotOn]} />
            ))}
          </View>
        </View>
      )}
      {!viewing && picks.length > 1 ? (
        <View style={styles.stripButtons}>
          <Chip label="Previous" accessibilityLabel="Previous exercise" testID="strip-previous" onPress={() => step(-1)} />
          <Chip label="Next" accessibilityLabel="Next exercise" testID="strip-next" onPress={() => step(1)} />
        </View>
      ) : null}
      {inProgress ? <Chip label="Finish" accessibilityLabel="Finish the workout" testID="strip-finish" selected onPress={finish} /> : null}
    </View>
  );

  const picture = pictureFor(current);
  const heading = (
    <View style={styles.heading}>
      {picture !== undefined ? (
        // The still picture of a top 50 exercise (GYM-237); decoration, the name beside it says what it is.
        <View aria-hidden style={styles.headerPicture} testID="exercise-picture">
          <Image source={picture} style={styles.headerPictureImage} contentFit="cover" accessible={false} />
        </View>
      ) : null}
      <Text accessibilityRole="header" style={styles.name} testID="exercise-name">
        {name}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={starred ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
        accessibilityState={{ selected: starred }}
        testID="exercise-star"
        onPress={() => setSession({ starredExercises: toggleStarred(session.starredExercises, current) })}
        style={({ pressed }) => [styles.star, pressed && styles.pressed]}>
        <Icon name="star" size={26} color={starred ? colors.accent : colors.textMuted} />
      </Pressable>
    </View>
  );

  const chips = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} testID="jump-chips" accessibilityLabel="Jump to a part of the page">
      {jumps.map((item) => (
        <Chip key={item.key} label={item.label} accessibilityLabel={`Jump to ${item.label}`} testID={`jump-${item.key}`} onPress={() => jump(item.key)} />
      ))}
    </ScrollView>
  );

  const startCard =
    !inProgress && !viewing ? (
      <Section title="Ready when you are" testID="start-card">
        <Text style={type.body}>
          {picks.length} {picks.length === 1 ? 'exercise' : 'exercises'} picked for today. Every set starts unchecked.
        </Text>
        <Button
          label="Start workout"
          variant="primary"
          testID="workout-start"
          onPress={() => {
            startWorkout();
            setMessage('Workout started.');
          }}
        />
      </Section>
    ) : null;

  const viewCard = viewing ? (
    <Section title="Not in today's workout" testID="view-card">
      <Text style={type.body}>You are looking at {name}. Add it to log its sets.</Text>
      <Button
        label="Add it to today's workout"
        variant="primary"
        testID="view-add"
        onPress={() => {
          setPicked([...picks, current]);
          setTodayWorkout({ currentExercise: current });
          setSession({ openedExercise: '' });
          setMessage(`${name} added to today's workout.`);
        }}
      />
      {picks.length > 0 ? <Button label={inProgress ? 'Back to your workout' : "Back to today's exercises"} variant="secondary" testID="view-back" onPress={() => setSession({ openedExercise: '' })} /> : null}
    </Section>
  ) : null;

  const modelBox = (
    <ModelBox
      slug={current}
      name={name}
      group={exercise?.group}
      model={model}
      onModel={(change) => setModel((m) => ({ ...m, ...change }))}
      onChangeGroups={() => toPick('groups')}
    />
  );
  // Save for offline (GYM-241): only in builds that download models; renders nothing in test builds.
  const saveOffline = !viewing && picks.length > 0 ? <SaveOffline ids={picks} /> : null;
  const tiles = !viewing && picks.length > 0 ? (
    <TodayTiles ids={picks} names={names} current={current} doneCounts={doneCounts} onPick={show} onEdit={() => toPick('exercises')} onAddMore={() => toPick('exercises')} />
  ) : null;
  const howTo = (
    <View ref={howRef}>
      <HowTo name={name} open={howOpen} onToggle={() => setHowOpen(!howOpen)} onJump={(at) => setModel((m) => ({ ...m, at }))} />
    </View>
  );
  const nextId = index >= 0 && index < picks.length - 1 ? picks[index + 1] : undefined;
  const sets = (
    <View ref={setsRef} onLayout={(e) => measure({ setsY: e.nativeEvent.layout.y, setsHeight: e.nativeEvent.layout.height })}>
      {viewing ? null : <RecordMessageBox />}
      {viewing ? (
        viewCard
      ) : (
        <SetsCard
          key={current}
          id={current}
          name={name}
          rows={rows}
          units={today.units}
          last={last}
          nextName={nextId ? exerciseName(nextId) : undefined}
          onBeforeLog={() => {
            if (!session.workoutInProgress) startWorkout();
          }}
          onNext={() => nextId && show(nextId)}
          onFinish={finish}
          inProgress={session.workoutInProgress}
          onGear={() => setGear(true)}
          // The coach's message box starts with "About (exercise name): " (GYM-133).
          onAskCoach={() => openCoach({ about: name })}
          onChecked={(setNumber) => noteSetChecked(current, setNumber)}
          openRequest={openRequest}
        />
      )}
    </View>
  );
  const why = (
    <View ref={whyRef}>
      <WhyItWorks />
    </View>
  );
  const stats = (
    <View ref={statsRef}>
      <YourStats
        key={current}
        plan={session.plan}
        name={name}
        units={today.units}
        rows={rows}
        last={last && historyEntry ? { ...last, daysAgo: historyEntry.daysAgo } : undefined}
        onAllStats={() => open(screens.stats.path)}
        onGoPro={openGoPro}
      />
    </View>
  );
  const related = (
    <View ref={relatedRef}>
      <Related key={current} related={relatedExercises(exercise)} canChange={!viewing && index >= 0} onSwap={swapIn} onAdd={addToToday} onAll={() => toPick('exercises', exercise?.group)} />
    </View>
  );
  const videos = (
    <View ref={videosRef}>
      <Videos key={current} id={current} name={name}>
        <BannerAd />
      </Videos>
    </View>
  );
  const suggestion = <SuggestionBox key={current} at={model.at} />;
  const comments = (
    <View ref={commentsRef}>
      <Comments key={current} id={current} profileName={session.profileName} />
    </View>
  );

  // Phone: the pinned logger shows while the Sets and reps card is mostly out of view (GYM-250).
  const showLogBar = !wide && !viewing && index >= 0 && setsOut;
  const logBar = showLogBar ? (
    <View style={styles.logBarSlot}>
      <LogBar
        key={current}
        id={current}
        rows={rows}
        units={today.units}
        nextName={nextId ? exerciseName(nextId) : undefined}
        onBeforeLog={() => {
          if (!session.workoutInProgress) startWorkout();
        }}
        onChecked={(setNumber) => noteSetChecked(current, setNumber)}
        onOpenSet={openSet}
        onNext={() => nextId && show(nextId)}
      />
    </View>
  ) : null;

  const top = (
    <View style={styles.stack}>
      {strip}
      {heading}
    </View>
  );
  // Pinned under the title while the page scrolls (stickyHeaderIndices below).
  const chipsBar = (
    <View style={[styles.chipsBar, wide && styles.chipsBarWide]} onLayout={(e) => measure({ chips: e.nativeEvent.layout.height })}>
      <View style={styles.chipsInner}>{chips}</View>
    </View>
  );
  const mainScroll = (main: ReactNode) => (
    <ScrollView
      ref={scroll}
      style={styles.mainScroll}
      stickyHeaderIndices={[1]}
      scrollEventThrottle={32}
      onScroll={(e) => measure({ scrollY: e.nativeEvent.contentOffset.y })}
      onLayout={(e) => measure({ view: e.nativeEvent.layout.height })}
      contentContainerStyle={[styles.body, wide && styles.bodyWide, inProgress && styles.bodyWithFinish, showLogBar && styles.bodyWithLogBar]}>
      {top}
      {chipsBar}
      <View ref={content} style={styles.stack} onLayout={(e) => measure({ contentY: e.nativeEvent.layout.y })}>
        <Note text={message} testID="workout-message" onPress={() => setMessage('')} />
        {main}
        <TestButtons />
      </View>
    </ScrollView>
  );

  let page: ReactNode;
  if (wide) {
    // Tablet and computer: the page scrolls on the left and the logger keeps its own column on the right (GYM-250).
    page = (
      <View style={styles.split}>
        {mainScroll(
          <>
            {modelBox}
            {howTo}
            {why}
            {videos}
            {stats}
            {related}
            {suggestion}
            {comments}
          </>
        )}
        <View style={[styles.side, size === 'desktop' && styles.sideDesktop]} testID="logger-column">
          <ScrollView ref={sideScroll} contentContainerStyle={[styles.sideBody, inProgress && styles.bodyWithFinish]}>
            <View ref={sideContent} style={styles.sideStack}>
              {startCard}
              {sets}
              {tiles}
              {saveOffline}
            </View>
          </ScrollView>
        </View>
      </View>
    );
  } else {
    page = mainScroll(
      <>
        {startCard}
        {modelBox}
        {tiles}
        {saveOffline}
        {howTo}
        {sets}
        {why}
        {stats}
        {related}
        {videos}
        {suggestion}
        {comments}
      </>
    );
  }

  return (
    <View style={styles.root} testID={`screen-${screens.workout.number}`}>
      {page}
      {logBar}
      {inProgress ? (
        <View
          style={wide ? [styles.finishSlotWide, size === 'desktop' ? styles.finishBesideSideDesktop : styles.finishBesideSide] : [styles.finishSlot, showLogBar && styles.finishSlotAboveLogBar]}
          pointerEvents="box-none">
          <Button label="Finish workout" variant="primary" testID="finish-workout" onPress={finish} style={styles.finishButton} />
        </View>
      ) : null}
      {/* The one Standard sets and reps panel, shared with Your workout (stream 2). */}
      <StandardPanel visible={gear} onClose={() => setGear(false)} />
    </View>
  );
}

/** Test-only buttons the shell check uses (check-shell clicks open-6 from screen 5). */
function TestButtons() {
  const today = useTodayWorkout();
  if (!showTestButtons) return null;
  const last = today.finished[0];
  return (
    <>
      {/* Test build only: what the last Finish saved, for scripts/check-workout.py. */}
      {last ? (
        <Text style={type.small} testID="test-last-finished">
          {last.exercises.map((item) => `${item.id}:${item.sets.filter((row) => row.done).length}/${item.sets.length}`).join(' ')}
        </Text>
      ) : null}
      <PlaceholderButton
      label={`Open ${screens.stats.number} ${screens.stats.name}`}
      testID={`open-${screens.stats.number}`}
      onPress={() => open(screens.stats.path)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { padding: spacing.lg, paddingBottom: spacing.xxl },
  bodyWide: { padding: spacing.xl, paddingBottom: spacing.xxl },
  bodyWithFinish: { paddingBottom: 120 },
  stack: { gap: spacing.lg, width: '100%', maxWidth: 1180, alignSelf: 'center' },
  strip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  stripCount: { flexGrow: 1, flexBasis: 140, gap: spacing.xs },
  stripButtons: { flexDirection: 'row', gap: spacing.sm },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.accent, width: 18 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerPicture: { width: 56, height: 56, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surface },
  headerPictureImage: { width: '100%', height: '100%' },
  name: { ...type.title, flex: 1, minWidth: 0 },
  star: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  chips: { gap: spacing.sm, paddingRight: spacing.lg },
  // Reaches across the page's side padding so nothing scrolls past beside the pinned chips.
  // Padding, not margin: a pinned header keeps its top margin as a gap that the page shows through.
  chipsBar: { backgroundColor: colors.background, paddingVertical: spacing.md, marginHorizontal: -spacing.lg, paddingHorizontal: spacing.lg },
  chipsBarWide: { marginHorizontal: -spacing.xl, paddingHorizontal: spacing.xl },
  chipsInner: { width: '100%', maxWidth: 1180, alignSelf: 'center' },
  mainScroll: { flex: 1 },
  bodyWithLogBar: { paddingBottom: 120 + layout.logBarHeight },
  split: { flex: 1, flexDirection: 'row' },
  side: { width: layout.loggerColumnWidth, borderLeftWidth: 1, borderLeftColor: colors.line, backgroundColor: colors.background },
  sideDesktop: { width: layout.loggerColumnWidthDesktop },
  sideBody: { padding: spacing.lg, paddingBottom: spacing.xxl },
  sideStack: { gap: spacing.lg },
  logBarSlot: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  finishSlotAboveLogBar: { bottom: layout.logBarHeight + spacing.md },
  // Tablet and computer: the floating Finish sits over the exercise column, clear of the logger column's buttons.
  finishBesideSide: { right: layout.loggerColumnWidth + spacing.xl },
  finishBesideSideDesktop: { right: layout.loggerColumnWidthDesktop + spacing.xl },
  finishSlot: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md },
  finishSlotWide: { position: 'absolute', right: spacing.xl, bottom: spacing.xl },
  finishButton: { minWidth: 220, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
});

