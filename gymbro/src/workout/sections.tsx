/**
 * The lower sections of the Workout screen, in the GYM-60 order: Why it works, Your stats,
 * Easier harder similar, Watch it done, the suggestion box and Comments. No server exists yet,
 * so each works on stand-in data in this session only (see stand-in.ts).
 */

import { useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View, type LayoutChangeEvent } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import type { Exercise } from '@/pick/library';
import type { PlannedSet } from '@/state/today-workout';

import { formatNumber, oneRepMax } from './sets';
import { useAppTeamAdmin } from './app-team';
import { appTeamDraft, appTeamPostedText, appTeamReply, canReplyAsAppTeam, commentThreads } from './comment-threads';
import { addWaiting, commentsFor, newCommentId, setComments, toggleLike, useCommunity } from './community';
import { rangeDays, standInVideos, statsRanges, timeText, youTubeId, type Comment } from './stand-in';
import { Chip, LinkButton, Note, Section, styles as ui } from './ui';

type Layout = (event: LayoutChangeEvent) => void;

export function WhyItWorks({ onLayout }: { onLayout?: Layout }) {
  return (
    <Section title="Why it works" testID="why-it-works" onLayout={onLayout}>
      <Text style={type.body}>
        The reviewed summary for this exercise is not written yet. It comes with the exercise guide (GYM-35), backed by checked research and reviewed by a physical therapist.
      </Text>
      <Text style={type.small}>Sources are listed here once the summary is written. American College of Sports Medicine first:</Text>
      <LinkButton label="American College of Sports Medicine (acsm.org)" testID="source-link" onPress={() => Linking.openURL('https://acsm.org/')} />
    </Section>
  );
}

export function YourStats({
  plan,
  name,
  units,
  rows,
  last,
  onLayout,
  onAllStats,
  onGoPro,
}: {
  plan: 'free' | 'pro';
  name: string;
  units: 'lb' | 'kg';
  rows: PlannedSet[];
  last?: { sets: number; reps: number; weight: number; daysAgo: number };
  onLayout?: Layout;
  onAllStats: () => void;
  onGoPro: () => void;
}) {
  const [range, setRange] = useState<(typeof statsRanges)[number]>('90d');
  if (plan === 'free') {
    return (
      <Section title="Your stats" testID="your-stats" onLayout={onLayout}>
        <View style={styles.locked} testID="stats-locked">
          <Icon name="lock" size={28} color={colors.accent} />
          <Text style={[type.bodyBold, styles.center]}>Your stats for {name} are part of Pro</Text>
          <Text style={[type.small, styles.center]}>Best set, estimated one-rep max, sessions and the chart.</Text>
          <Button label="Go Pro" variant="primary" testID="stats-go-pro" onPress={onGoPro} />
        </View>
      </Section>
    );
  }
  // Stand-in numbers: today's checked sets and the last time from the stand-in history (GYM-18 brings the real history).
  const days = rangeDays[range];
  const sessions: { label: string; weight: number; reps: number }[] = [];
  if (last && last.daysAgo <= days) sessions.push({ label: last.daysAgo === 0 ? 'Today' : `${last.daysAgo}d ago`, weight: last.weight, reps: last.reps });
  const doneToday = rows.filter((row) => row.done);
  if (doneToday.length > 0) {
    const best = doneToday.reduce((a, b) => (b.weight * b.reps > a.weight * a.reps ? b : a));
    sessions.push({ label: 'Today', weight: best.weight, reps: best.reps });
  }
  const best = sessions.reduce<{ weight: number; reps: number } | null>((a, b) => (!a || b.weight > a.weight ? b : a), null);
  const top = Math.max(1, ...sessions.map((s) => s.weight));
  const topReps = Math.max(1, ...sessions.map((s) => s.reps));
  return (
    <Section title="Your stats" testID="your-stats" onLayout={onLayout}>
      <View style={ui.row} accessibilityLabel="Time range">
        {statsRanges.map((key) => (
          <Chip key={key} label={key} accessibilityLabel={`Range ${key}`} selected={range === key} testID={`range-${key}`} onPress={() => setRange(key)} />
        ))}
      </View>
      <View style={styles.numbers} testID="stats-numbers">
        <Stat label="Best set" value={best ? `${formatNumber(best.weight)} ${units} × ${best.reps}` : 'None yet'} />
        <Stat label="Est. one-rep max" value={best && best.weight > 0 ? `${formatNumber(oneRepMax(best.weight, best.reps))} ${units}` : 'None yet'} />
        <Stat label={`Sessions in ${range}`} value={String(sessions.length)} />
      </View>
      <View style={styles.chart} testID="stats-chart" accessibilityLabel={`Chart of ${sessions.length} sessions in ${range}`}>
        {sessions.length === 0 ? (
          <Text style={type.small}>Nothing logged in this range yet.</Text>
        ) : (
          sessions.map((s, i) => (
            <View key={i} style={styles.barCol}>
              <View style={styles.barArea}>
                <View style={[styles.bar, { height: `${Math.max(6, (s.weight / top) * 100)}%` }]} />
                <View style={[styles.repDot, { bottom: `${(s.reps / topReps) * 92}%` }]} />
              </View>
              <Text style={type.label}>{s.label}</Text>
            </View>
          ))
        )}
      </View>
      <Text style={type.small}>Bars are the weight, dots are reps. Stand-in numbers until the history is on the server.</Text>
      <LinkButton label="All your stats" testID="all-stats" onPress={onAllStats} />
    </Section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={type.label}>{label}</Text>
      <Text style={type.bodyBold}>{value}</Text>
    </View>
  );
}

export function Related({
  related,
  onLayout,
  onAll,
  onSwap,
  onAdd,
  canChange,
}: {
  related: { easier: Exercise[]; harder: Exercise[]; similar: Exercise[] };
  onLayout?: Layout;
  onAll: () => void;
  onSwap: (id: string) => void;
  /** False when it is already in today's workout. */
  onAdd: (id: string) => boolean;
  /** False when the exercise on screen is not in today's workout, so there is nothing to swap. */
  canChange: boolean;
}) {
  const [chosen, setChosen] = useState('');
  const [message, setMessage] = useState('');
  const card = (exercise: Exercise, kind: string) => {
    const on = chosen === exercise.id;
    return (
      <Pressable
        key={exercise.id}
        accessibilityRole="button"
        accessibilityLabel={`${kind}: ${exercise.name}`}
        accessibilityState={{ selected: on }}
        aria-pressed={on}
        testID={`related-${exercise.id}`}
        onPress={() => {
          setChosen(on ? '' : exercise.id);
          setMessage('');
        }}
        style={({ pressed }) => [styles.relCard, on && styles.relOn, pressed && ui.pressed]}>
        <Text style={type.label}>{kind}</Text>
        <Text numberOfLines={2} style={type.bodyBold}>
          {exercise.name}
        </Text>
      </Pressable>
    );
  };
  return (
    <Section title="Easier, harder, similar" testID="related" onLayout={onLayout}>
      <View style={styles.relGrid}>
        {related.easier.map((e) => card(e, 'Easier'))}
        {related.harder.map((e) => card(e, 'Harder'))}
      </View>
      <Text style={type.bodyBold}>Similar exercises</Text>
      <View style={styles.relGrid}>{related.similar.map((e) => card(e, 'Similar'))}</View>
      <Text style={type.small}>Stand-in picks from the same muscle group until the catalog links exercises (GYM-54).</Text>
      <Note text={message} testID="related-message" />
      <View style={ui.row}>
        <Button
          label="Swap it in for this exercise"
          lines={2}
          variant="secondary"
          testID="related-swap"
          style={styles.grow}
          onPress={() => {
            if (!chosen) return setMessage('Pick an exercise above first.');
            if (!canChange) return setMessage('This exercise is not in today’s workout.');
            onSwap(chosen);
            setChosen('');
            setMessage('Swapped in.');
          }}
        />
        <Button
          label="Add it to today's workout"
          variant="secondary"
          testID="related-add"
          style={styles.grow}
          onPress={() => {
            if (!chosen) return setMessage('Pick an exercise above first.');
            const added = onAdd(chosen);
            setChosen('');
            setMessage(added ? 'Added to the end of today’s workout.' : 'That one is already in today’s workout.');
          }}
        />
      </View>
      <LinkButton label="All exercises" testID="related-all" onPress={onAll} />
    </Section>
  );
}

export function Videos({ id, name, onLayout, children }: { id: string; name: string; onLayout?: Layout; children?: ReactNode }) {
  const [playing, setPlaying] = useState('');
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const community = useCommunity();
  const mine = community.waiting[id] ?? [];
  const add = () => {
    const videoId = youTubeId(link);
    if (!link.trim()) return setMessage('Paste a YouTube link first.');
    if (!videoId) return setMessage('That is not a YouTube link.');
    if (mine.includes(videoId)) return setMessage('That video is already added to this exercise.');
    const total = Object.values(community.waiting).reduce((sum, list) => sum + list.length, 0);
    if (total >= 5) return setMessage('Up to 5 links can wait for review at a time.');
    addWaiting(id, videoId);
    setLink('');
    setMessage('Thanks. Your link shows to everyone once the app team approves it.');
  };
  return (
    <Section title="Watch it done" testID="videos" onLayout={onLayout}>
      <View style={styles.relGrid}>
        {standInVideos(name).map((video) => (
          <Pressable
            key={video.key}
            accessibilityRole="button"
            accessibilityLabel={`${playing === video.key ? 'Stop' : 'Play'} video: ${video.title}, ${video.channel}`}
            testID={`video-${video.key}`}
            onPress={() => setPlaying(playing === video.key ? '' : video.key)}
            style={({ pressed }) => [styles.video, pressed && ui.pressed]}>
            <View style={styles.videoFrame}>
              <Text style={styles.videoText}>{playing === video.key ? 'Playing (stand-in)' : '▶ Video goes here'}</Text>
            </View>
            <Text numberOfLines={2} style={type.bodyBold}>
              {video.title}
            </Text>
            <Text style={type.small}>{video.channel}</Text>
          </Pressable>
        ))}
      </View>
      {mine.map((videoId) => (
        <Text key={videoId} style={type.small} testID="video-waiting">
          youtu.be/{videoId}: Waiting for review
        </Text>
      ))}
      <View style={styles.inputRow}>
        <TextInput
          accessibilityLabel="Add a YouTube link"
          placeholder="Paste a YouTube link"
          placeholderTextColor={colors.textMuted}
          testID="video-link"
          value={link}
          onChangeText={setLink}
          onSubmitEditing={add}
          style={styles.input}
        />
        <Button label="Add" variant="secondary" testID="video-add" onPress={add} />
      </View>
      <Note text={message} testID="video-message" />
      {children}
    </Section>
  );
}

const suggestionTypes = ['Wrong name', 'Wrong movement', 'Wrong muscles', 'Animation glitch', 'Other'] as const;

export function SuggestionBox({ at }: { at: number }) {
  const [kind, setKind] = useState<string>('');
  const [textValue, setText] = useState('');
  const [moment, setMoment] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const send = () => {
    if (!textValue.trim()) return setMessage('Say what should change first.');
    setMessage('Thanks. The app team reads every suggestion. The reply shows in Profile under My suggestions.');
    setText('');
    setKind('');
    setMoment(null);
  };
  return (
    <Section title="Something wrong with this exercise?" testID="suggestion-box">
      <Text style={type.small}>Private to the app team.</Text>
      <View style={ui.row}>
        {suggestionTypes.map((name) => (
          <Chip key={name} label={name} selected={kind === name} testID={`suggest-type-${name.replace(/ /g, '-')}`} onPress={() => setKind(kind === name ? '' : name)} />
        ))}
      </View>
      <TextInput
        accessibilityLabel="What should change?"
        placeholder="What should change?"
        placeholderTextColor={colors.textMuted}
        testID="suggest-text"
        value={textValue}
        onChangeText={(value) => setText(value.slice(0, 1000))}
        maxLength={1000}
        multiline
        style={[styles.input, styles.multi]}
      />
      <Text style={type.small}>{textValue.length} of 1,000</Text>
      <View style={ui.row}>
        <Chip
          label={moment === null ? `Mark the moment (${timeText(at)})` : `Moment marked: ${timeText(moment)}`}
          testID="suggest-moment"
          selected={moment !== null}
          onPress={() => setMoment(moment === null ? at : null)}
        />
      </View>
      <Button label="Send suggestion" variant="primary" testID="suggest-send" onPress={send} />
      <Note text={message} testID="suggest-message" />
    </Section>
  );
}

const pageSize = 20;

export function Comments({ id, profileName, onLayout }: { id: string; profileName: string; onLayout?: Layout }) {
  const [sort, setSort] = useState<'newest' | 'liked'>('newest');
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState('');
  const [shown, setShown] = useState(pageSize);
  const [message, setMessage] = useState('');
  // GYM-15.4: the comment the admin is answering as the App team, if any.
  const [teamReplyTo, setTeamReplyTo] = useState('');
  const isAdmin = useAppTeamAdmin();
  const community = useCommunity();
  const list = commentsFor(community, id);
  const sorted = commentThreads(list, sort);
  const teamParent = isAdmin ? list.find((c) => c.id === teamReplyTo) : undefined;
  const update = (next: Comment[]) => setComments(id, next);
  const post = () => {
    if (!draft.trim()) return setMessage('Write something first.');
    if (teamParent && !editing) {
      const reply = appTeamReply(teamParent, draft, profileName, newCommentId());
      if (reply) update([reply, ...list.map((c) => ({ ...c, minutesAgo: c.minutesAgo + 1 }))]);
      setTeamReplyTo('');
      setMessage(appTeamPostedText(teamParent));
    } else if (editing) {
      update(list.map((c) => (c.id === editing ? { ...c, text: draft.trim() } : c)));
      setEditing('');
      setMessage('Comment changed.');
    } else {
      update([{ id: newCommentId(), author: profileName, text: draft.trim(), minutesAgo: 0, likes: 0, mine: true }, ...list.map((c) => ({ ...c, minutesAgo: c.minutesAgo + 1 }))]);
      setSort('newest');
      setMessage('Posted.');
    }
    setDraft('');
  };
  return (
    <Section title="Comments" testID="comments" onLayout={onLayout}>
      <View style={ui.row}>
        <Chip label="Newest" selected={sort === 'newest'} testID="comments-newest" onPress={() => setSort('newest')} />
        <Chip label="Most liked" selected={sort === 'liked'} testID="comments-liked" onPress={() => setSort('liked')} />
      </View>
      <TextInput
        accessibilityLabel={editing ? 'Change your comment' : 'Add a public comment'}
        placeholder="Add a public comment"
        placeholderTextColor={colors.textMuted}
        testID="comment-text"
        value={draft}
        onChangeText={setDraft}
        multiline
        style={[styles.input, styles.multi]}
      />
      {teamParent && !editing ? (
        <View style={styles.teamNote} testID="comment-team-replying">
          <AppTeamBadge />
          <Text style={[type.small, styles.grow]}>Replying to {teamParent.author}. They get a notice.</Text>
        </View>
      ) : null}
      <View style={ui.row}>
        <Button label={editing ? 'Save comment' : teamParent ? 'Post as app team' : 'Post comment'} variant="primary" testID="comment-post" onPress={post} style={styles.grow} />
        {editing || teamParent ? (
          <Button
            label="Cancel"
            variant="quiet"
            testID="comment-cancel"
            onPress={() => {
              setEditing('');
              setTeamReplyTo('');
              setDraft('');
            }}
          />
        ) : null}
      </View>
      <Text style={type.small}>Comments are public.</Text>
      <Note text={message} testID="comment-message" />
      <View style={styles.comments} testID="comment-list">
        {sorted.slice(0, shown).flatMap((thread) => [thread.comment, ...thread.replies]).map((c) => {
          const isLiked = community.liked.includes(`${id}:${c.id}`);
          const parent = c.replyTo ? list.find((x) => x.id === c.replyTo) : undefined;
          return (
            <View key={c.id} style={[styles.comment, parent && styles.reply]} testID={`comment-${c.id}`}>
              <View style={styles.author}>
                <Text style={type.bodyBold}>{c.author}</Text>
                {c.appTeam ? <AppTeamBadge testID={`comment-badge-${c.id}`} /> : null}
              </View>
              {parent ? <Text style={type.small}>Reply to {parent.author}</Text> : null}
              <Text style={type.body}>{c.text}</Text>
              <View style={styles.commentActions}>
                <Chip
                  label={`Like ${c.likes}`}
                  accessibilityLabel={isLiked ? `Take back your like, ${c.likes} likes` : `Like, ${c.likes} likes`}
                  selected={isLiked}
                  testID={`comment-like-${c.id}`}
                  onPress={() => toggleLike(id, c.id)}
                />
                {c.mine ? (
                  <>
                    <Chip
                      label="Edit"
                      testID={`comment-edit-${c.id}`}
                      onPress={() => {
                        setEditing(c.id);
                        setTeamReplyTo('');
                        setDraft(c.text);
                      }}
                    />
                    <Chip
                      label="Delete"
                      testID={`comment-delete-${c.id}`}
                      onPress={() => {
                        update(list.filter((x) => x.id !== c.id));
                        setMessage('Comment deleted.');
                      }}
                    />
                  </>
                ) : (
                  <>
                    <Chip label="Reply" accessibilityLabel={`Reply to ${c.author}`} testID={`comment-reply-${c.id}`} onPress={() => { setTeamReplyTo(''); setDraft(`@${c.author} `); }} />
                    {canReplyAsAppTeam(isAdmin, c) ? (
                      <Chip
                        label="Reply as app team"
                        accessibilityLabel={`Reply to ${c.author} as the app team`}
                        testID={`comment-team-reply-${c.id}`}
                        onPress={() => {
                          setEditing('');
                          setTeamReplyTo(c.id);
                          setDraft(appTeamDraft(c));
                          setMessage('');
                        }}
                      />
                    ) : null}
                    <Chip label="Report" accessibilityLabel={`Report the comment by ${c.author}`} testID={`comment-report-${c.id}`} onPress={() => setMessage('Sent to the app team. Nothing is hidden.')} />
                  </>
                )}
              </View>
            </View>
          );
        })}
      </View>
      {sorted.length > shown ? <Button label="Show more" variant="secondary" testID="comments-more" onPress={() => setShown(shown + pageSize)} /> : null}
    </Section>
  );
}

/** The orange App team badge on replies from Ryan's admin account (GYM-15.4). */
function AppTeamBadge({ testID }: { testID?: string }) {
  return (
    <View style={styles.badge} testID={testID} accessibilityLabel="App team">
      <Text style={styles.badgeText}>App team</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  locked: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.accentSoft },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  stat: { flexGrow: 1, flexBasis: 120, gap: 2, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.lg, minHeight: 140, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.background },
  barCol: { alignItems: 'center', gap: spacing.xs, width: 56 },
  barArea: { height: 110, width: 32, justifyContent: 'flex-end' },
  bar: { width: 32, backgroundColor: colors.accent, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  repDot: { position: 'absolute', left: 10, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.text },
  relGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  relCard: { flexGrow: 1, flexBasis: 140, minHeight: touchTarget + 20, gap: 2, padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.surfaceRaised },
  relOn: { borderColor: colors.accent },
  grow: { flexGrow: 1, flexBasis: 200 },
  video: { flexGrow: 1, flexBasis: 200, gap: spacing.xs },
  videoFrame: { aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: colors.background },
  videoText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.textMuted },
  inputRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  input: {
    flexGrow: 1,
    flexBasis: 200,
    minHeight: touchTarget + 4,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  multi: { minHeight: 88, paddingTop: spacing.sm, textAlignVertical: 'top' },
  comments: { gap: spacing.sm },
  comment: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  commentActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  reply: { marginLeft: spacing.lg, borderLeftWidth: 3, borderLeftColor: colors.accent },
  author: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  badge: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.onAccent },
  teamNote: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.accentSoft },
});
