/**
 * Screen 9a, Progress photos (GYM-12, GYM-171, GYM-172, GYM-173, GYM-174, GYM-175, GYM-176, GYM-205, GYM-207).
 * The person takes a private photo in a set pose; on Pro the app compares it with the last photo.
 * Server off: Take today's photo adds a clearly labelled stand-in tile on this device, as before.
 * Server on (or ?picker= in a test build), GYM-12 and GYM-94.4: Take today's photo asks camera or library, gets the
 * photo ready (shrunk under 4 MB) and uploads it; the Today frame shows it with "Uploading..." until it is saved,
 * and a failed upload can be sent again with Try again. View side by side (Pro, GYM-173) shows last time and today
 * large with the days between and the body weight change; nothing is sent for it.
 * The photo AI service is not connected: the What changed card says so, and nothing is sent even after Allow.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { useInert } from '@/hooks/use-inert';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useCoverFrame } from '@/shell/frame-cover';
import { screens } from '@/shell/routes';
import { getSocial, postPhotoComparison, removePost } from '@/social/store';
import { useSession } from '@/state/session';
import { useTodayWorkout } from '@/state/today-workout';

import { photoMode, uploadProgressPhoto } from './photo-actions';
import { busy, changeSummary } from './photo-core';
import { PhotoTile, poseLabel } from './photo-tile';
import { PhotoFlowPanel, usePhotoFlow } from './photo-upload';
import { addTodayPhoto } from './photos-card';
import { deletePhotos, getProfile, liveProfile, poses, refreshProfile, setPhotoPermission, setProfile, useProfile, type Pose, type PostedComparison, type ProgressPhoto } from './store';
import { Card, Choice, LockedCard, Message, PrivateTag, SmallButton, SwitchRow, shared } from './ui';
import { dayText, today, weightText, type Units } from './units';
import { useDialogFocus } from './use-dialog-focus';

function weightOf(photo: ProgressPhoto, units: Units): string {
  return photo.weight ? weightText(photo.weight, units) : 'no weight logged';
}

/** Asked once before the first comparison and before any photo would be sent (GYM-175). Exact words not settled. */
function PermissionSheet({ onAllow, onNotNow }: { onAllow: () => void; onNotNow: () => void }) {
  const size = useScreenSize();
  useCoverFrame(true);
  // Escape counts as Not now.
  const dialogRef = useDialogFocus(onNotNow);
  return (
    <View style={[styles.sheetArea, size !== 'phone' && styles.sheetAreaWide]} testID="permission-sheet">
      <View ref={dialogRef} role="dialog" aria-modal aria-label="Compare your photos?" style={[styles.sheet, size !== 'phone' && styles.sheetWide]}>
        <Text accessibilityRole="header" style={type.title}>
          Compare your photos?
        </Text>
        <Text style={type.body}>
          To say what changed, gymbro sends your last photo and today&apos;s photo to an AI service. It may keep them for up to 30 days
          only to check for abuse, never for training.
        </Text>
        <Text style={type.small}>You can take this back any time in Profile, under Progress photos.</Text>
        <Text style={type.small} testID="permission-stand-in">
          Stand-in: no AI service is connected yet, so nothing is sent even if you allow it.
        </Text>
        <View style={styles.equal}>
          <SmallButton label="Allow" primary testID="permission-allow" style={styles.equalButton} onPress={onAllow} />
          <SmallButton label="Not now" testID="permission-not-now" style={styles.equalButton} onPress={onNotNow} />
        </View>
      </View>
    </View>
  );
}

/** Last time and today, large, side by side (Pro, GYM-173). Only on this device: nothing is sent. */
function CompareSheet({ last, now, units, onClose }: { last: ProgressPhoto; now: ProgressPhoto; units: Units; onClose: () => void }) {
  const size = useScreenSize();
  useCoverFrame(true);
  const dialogRef = useDialogFocus(onClose);
  const summary = changeSummary(last, now, units);
  const side = (label: string, photo: ProgressPhoto, testID: string) => (
    <View style={styles.compareHalf} testID={testID}>
      <Text style={type.label}>{label}</Text>
      <PhotoTile photo={photo} testID={`${testID}-photo`} />
      <Text style={type.bodyBold}>{dayText(photo.day)}</Text>
      <Text style={type.small}>{weightOf(photo, units)}</Text>
    </View>
  );
  return (
    <View style={[styles.sheetArea, size !== 'phone' && styles.sheetAreaWide]} testID="compare-sheet">
      <View
        ref={dialogRef}
        role="dialog"
        aria-modal
        aria-label="Last time and today, side by side"
        style={[styles.compareSheet, size !== 'phone' && styles.sheetWide, size !== 'phone' && styles.compareWide]}>
        <ScrollView contentContainerStyle={styles.compareBody}>
          <Text accessibilityRole="header" style={type.title}>
            {poseLabel(now.pose)}: last time and today
          </Text>
          <View style={styles.comparePair}>
            {side('Last time', last, 'compare-last')}
            {side('Today', now, 'compare-today')}
          </View>
          <View style={styles.group}>
            <Text style={type.bodyBold} testID="compare-days">
              {summary.daysText}
            </Text>
            <Text style={type.body} testID="compare-weight">
              {summary.weightText}
            </Text>
            <Text style={type.small}>Only you can see this. Nothing is sent to anyone.</Text>
          </View>
          <SmallButton label="Close" primary accessibilityLabel="Close side by side" testID="compare-close" onPress={onClose} />
        </ScrollView>
      </View>
    </View>
  );
}

function AllPhotos({ onBack }: { onBack: () => void }) {
  const profile = useProfile();
  const { units } = useTodayWorkout();
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const list = [...profile.photos].sort((a, b) => b.day - a.day);
  return (
    <View style={styles.stack} testID="all-photos">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to Progress photos"
        testID="all-photos-back"
        onPress={onBack}
        style={({ pressed }) => [styles.backRow, pressed && { opacity: 0.7 }]}>
        <Icon name="back" size={20} color={colors.accent} />
        <Text style={[type.bodyBold, { color: colors.accent }]}>Back to Progress photos</Text>
      </Pressable>
      <View style={shared.row}>
        <Text accessibilityRole="header" style={[type.title, shared.grow]}>
          All my photos
        </Text>
        <PrivateTag testID="all-photos-private" />
      </View>
      <Text style={type.small}>Newest first. Only you can open this list. Dates cannot be changed.</Text>
      <Message text={message} testID="all-photos-message" />
      {list.length === 0 ? (
        <Text style={type.small} testID="all-photos-empty">
          No progress photos yet.
        </Text>
      ) : (
        list.map((photo) => (
          <View key={photo.id} style={styles.listRow} testID={`list-photo-${photo.id}`}>
            <View style={styles.thumb}>
              <PhotoTile photo={photo} />
            </View>
            <View style={shared.grow}>
              <Text style={type.bodyBold}>{dayText(photo.day)}</Text>
              <Text style={type.small}>
                {poseLabel(photo.pose)}, {weightOf(photo, units)}
              </Text>
            </View>
            <SmallButton
              label="Delete"
              danger
              accessibilityLabel={`Delete ${poseLabel(photo.pose)} photo from ${dayText(photo.day)}`}
              testID={`list-delete-${photo.id}`}
              onPress={() => {
                deletePhotos([photo.id]);
                setMessage(`Deleted the ${poseLabel(photo.pose)} photo from ${dayText(photo.day)}.`);
              }}
            />
          </View>
        ))
      )}
      {list.length > 0 ? (
        confirm ? (
          <View style={styles.confirm} testID="delete-all-confirm" role="alertdialog" aria-label="Delete all my photos?">
            <Text style={type.bodyBold}>Delete every progress photo?</Text>
            <Text style={type.small}>This cannot be undone. Any comparison you posted is taken down. Your account stays as it is.</Text>
            <View style={styles.equal}>
              <SmallButton
                label="Delete all"
                danger
                testID="delete-all-yes"
                style={styles.equalButton}
                onPress={() => {
                  setConfirm(false);
                  const server = liveProfile();
                  if (server) {
                    // delete_all_my_photos removes every row, then the files go (GYM-207).
                    return void server.deleteAllPhotos().then((result) => {
                      if (result && !result.ok) return setMessage(`Not deleted. ${result.message}`);
                      setProfile({ photos: [], posts: [] });
                      setMessage('All your progress photos are deleted.');
                    });
                  }
                  deletePhotos(profile.photos.map((p) => p.id));
                  setMessage('All your progress photos are deleted.');
                }}
              />
              <SmallButton label="Keep them" testID="delete-all-no" style={styles.equalButton} onPress={() => setConfirm(false)} />
            </View>
          </View>
        ) : (
          <SmallButton label="Delete all my photos" danger testID="delete-all" onPress={() => setConfirm(true)} />
        )
      ) : null}
    </View>
  );
}

export function ProgressPhotosScreen() {
  const session = useSession();
  const profile = useProfile();
  const { units } = useTodayWorkout();
  const size = useScreenSize();
  const pro = session.plan === 'pro';
  const [pose, setPose] = useState<Pose>('front');
  const [list, setList] = useState(false);
  const [asking, setAsking] = useState<'' | 'compare' | 'post'>('');
  const [viewing, setViewing] = useState(false);
  const [message, setMessage] = useState('');
  const behind = useInert(asking !== '' || viewing);
  // The photo flow (server on, or ?picker= in a test build). The pose is the one selected when it started.
  const [flowPose, setFlowPose] = useState<Pose>('front');
  const photoFlow = usePhotoFlow('progress', (image) => uploadProgressPhoto(image, flowPose));
  const mode = photoMode();
  // Server on: the photos and permission come from the server each time the screen opens (no-op otherwise).
  useFocusEffect(
    useCallback(() => {
      void refreshProfile();
    }, [])
  );

  const day = today();
  const ofPose = profile.photos.filter((photo) => photo.pose === pose);
  const todayPhoto = ofPose.find((photo) => photo.day === day) ?? null;
  const lastPhoto = ofPose.filter((photo) => photo.day < day).sort((a, b) => b.day - a.day)[0] ?? null;
  const post = profile.posts.find((p) => p.pose === pose);
  const both = !!todayPhoto && !!lastPhoto;
  // While a photo for this pose is being got ready or sent, the Today frame shows it with the busy line.
  const flowState = photoFlow.state;
  const sending = busy(flowState.phase) && flowState.phase !== 'choosing' && flowPose === pose;
  const pendingPhoto: ProgressPhoto | null = sending && flowState.image ? { id: 'pending', pose, day, weight: null, url: flowState.image.uri } : null;

  const postNow = () => {
    if (!todayPhoto || !lastPhoto) return;
    const posted = () =>
      setProfile({ posts: [...getProfile().posts.filter((p) => p.pose !== pose), { pose, photoIds: [lastPhoto.id, todayPhoto.id] }] });
    if (liveProfile()) {
      // Server on: post_photo_comparison through the social store (it replaces an older post for this pose).
      void postPhotoComparison(lastPhoto.id, todayPhoto.id).then((ok) => {
        if (ok) posted();
        setMessage(ok ? `Your ${poseLabel(pose)} comparison is posted to friends. They see the two photos and dates only.` : 'Not posted. Try again.');
      });
      return;
    }
    posted();
    setMessage(`Your ${poseLabel(pose)} comparison is posted to friends. They see the two photos and dates only. (Stand-in: friends do not get it yet.)`);
  };

  const removePosted = (old: PostedComparison) => {
    setProfile({ posts: profile.posts.filter((p) => p !== old) });
    setMessage('Post removed');
    if (liveProfile()) {
      // Server on: remove_photo_post on the person's own feed post for this pose (the social store has its id).
      const feedPost = getSocial().posts.find((p) => p.author === 'me' && p.kind === 'photos' && p.pose.toLowerCase() === pose);
      if (feedPost) removePost(feedPost.id);
    }
  };

  const allow = () => {
    setPhotoPermission('allowed');
    if (asking === 'post') postNow();
    setAsking('');
  };

  return (
    <View style={styles.root} testID={`screen-${screens.progressPhotos.number}`}>
      <View ref={behind} style={styles.root}>
      <ScrollView contentContainerStyle={[styles.body, size !== 'phone' && styles.bodyWide]} aria-hidden={asking !== '' || viewing}>
        <View style={[styles.stack, styles.limit]}>
          {list ? (
            <AllPhotos onBack={() => setList(false)} />
          ) : (
            <>
              <View style={shared.row}>
                <Text accessibilityRole="header" style={[type.title, shared.grow]}>
                  Progress check
                </Text>
                <PrivateTag testID="photos-private-tag" />
              </View>
              <Text style={type.small} testID="pose-hint">
                {lastPhoto
                  ? `Pose the same way as last time. Line up with the dashed outline of your last ${poseLabel(pose)} photo.`
                  : `Take your first ${poseLabel(pose)} photo. Next time an outline helps you line up.`}
              </Text>
              <Choice label="Pose" testID="pose" value={pose} options={poses} onChange={setPose} />
              <View style={styles.pair} testID="photo-pair">
                {pro ? (
                  <View style={styles.half} testID="last-time">
                    <Text style={type.label}>Last time</Text>
                    <PhotoTile photo={lastPhoto} emptyText="No earlier photo in this pose" testID="last-photo" />
                    <Text style={type.small} testID="last-date">
                      {lastPhoto ? `${dayText(lastPhoto.day)}, ${weightOf(lastPhoto, units)}` : ' '}
                    </Text>
                  </View>
                ) : null}
                <View style={[styles.half, !pro && styles.single]} testID="today">
                  <Text style={type.label}>Today</Text>
                  <PhotoTile
                    photo={pendingPhoto ?? todayPhoto}
                    outline={!!lastPhoto && !todayPhoto && !sending}
                    emptyText={sending ? '' : 'No photo today'}
                    testID="today-photo">
                    {sending ? (
                      <View style={styles.pending} testID="today-pending">
                        <Text style={styles.pendingText}>{flowState.phase === 'uploading' ? 'Uploading...' : 'Getting it ready...'}</Text>
                      </View>
                    ) : null}
                  </PhotoTile>
                  <Text style={type.small} testID="today-date">
                    {todayPhoto ? `${dayText(todayPhoto.day)}, ${weightOf(todayPhoto, units)}` : dayText(day)}
                  </Text>
                </View>
              </View>
              <View style={shared.row}>
                <SmallButton
                  label="Take today's photo"
                  primary
                  testID="take-photo"
                  disabled={busy(flowState.phase)}
                  onPress={() => {
                    if (mode) {
                      setMessage('');
                      setFlowPose(pose);
                      return photoFlow.begin();
                    }
                    addTodayPhoto(pose);
                    setMessage(`Stand-in ${poseLabel(pose)} photo saved for ${dayText(day)}. The camera and photo library come in a later ticket.`);
                  }}
                />
                {todayPhoto && !sending ? (
                  <SmallButton
                    label="Delete today's photo"
                    danger
                    testID="delete-today"
                    onPress={() => {
                      deletePhotos([todayPhoto.id]);
                      setMessage(`Today's ${poseLabel(pose)} photo is deleted.`);
                    }}
                  />
                ) : null}
              </View>
              <PhotoFlowPanel flow={photoFlow} purpose="progress" id="take-flow" />
              <Message text={message} testID="photos-screen-message" />
              {pro && both && !sending ? (
                <SmallButton label="View side by side" accessibilityLabel="View last time and today side by side" testID="compare-view" onPress={() => setViewing(true)} />
              ) : null}
              {!pro ? (
                <LockedCard
                  testID="locked-compare-9a"
                  text="Go Pro to see your last photo next to today's, and what changed: days between, body weight then and now, and change by body area."
                />
              ) : (
                <Card title="What changed" testID="what-changed">
                  {!lastPhoto ? (
                    <Text style={type.small} testID="changed-no-last">
                      No earlier {poseLabel(pose)} photo yet. Next time you can compare.
                    </Text>
                  ) : !todayPhoto ? (
                    <Text style={type.small} testID="changed-no-today">
                      Take today&apos;s photo to compare it with {dayText(lastPhoto.day)}.
                    </Text>
                  ) : profile.photoPermission === 'unasked' ? (
                    <>
                      <Text style={type.small}>See what changed since {dayText(lastPhoto.day)}.</Text>
                      <SmallButton label="Compare photos" primary testID="compare-photos" onPress={() => setAsking('compare')} />
                    </>
                  ) : profile.photoPermission === 'notNow' ? (
                    <View style={styles.group} testID="changed-not-now">
                      <Text style={type.small}>Photo comparison is off, so nothing was sent. Your photo is saved.</Text>
                      <SmallButton label="Allow photo comparison" testID="allow-later" onPress={() => setPhotoPermission('allowed')} />
                    </View>
                  ) : (
                    <View style={styles.group} testID="changed-result">
                      <Text style={type.body} testID="changed-days">
                        {day - lastPhoto.day} days between photos
                      </Text>
                      <Text style={type.body} testID="changed-weight">
                        Body weight: {weightOf(lastPhoto, units)} then, {weightOf(todayPhoto, units)} now
                      </Text>
                      <Text style={type.small} testID="changed-stand-in">
                        Change by body area and the estimate come from the photo AI service, which is not connected yet. Nothing was sent.
                      </Text>
                    </View>
                  )}
                </Card>
              )}
              {pro ? (
                <Card title="Who sees this" testID="who-sees">
                  <SwitchRow
                    label="Post this comparison to friends"
                    hint={both ? 'Off: this comparison is not posted. Friends see just the two photos and dates.' : 'Needs a last photo and a photo today in this pose.'}
                    on={false}
                    disabled={!both}
                    onChange={() => {
                      if (profile.photoPermission !== 'allowed') setAsking('post');
                      else postNow();
                    }}
                    testID="post-switch"
                  />
                  {post ? (
                    <View style={styles.postedRow} testID="posted-line">
                      <Text style={[type.body, shared.grow]}>Your {poseLabel(pose)} comparison is posted to friends.</Text>
                      <SmallButton
                        label="Remove"
                        accessibilityLabel="Remove the posted comparison"
                        testID="remove-post"
                        onPress={() => removePosted(post)}
                      />
                    </View>
                  ) : null}
                </Card>
              ) : null}
              <SmallButton label="See all my photos" testID="see-all-photos" onPress={() => setList(true)} />
            </>
          )}
        </View>
      </ScrollView>
      </View>
      {viewing && lastPhoto && todayPhoto ? (
        <CompareSheet last={lastPhoto} now={todayPhoto} units={units} onClose={() => setViewing(false)} />
      ) : null}
      {asking ? (
        <PermissionSheet
          onAllow={allow}
          onNotNow={() => {
            setPhotoPermission('notNow');
            setAsking('');
            setMessage('Your photo is saved. Nothing was sent.');
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: spacing.lg, paddingBottom: 120 },
  bodyWide: { padding: spacing.xl, paddingBottom: 120 },
  stack: { gap: spacing.md },
  limit: { width: '100%', maxWidth: 720 },
  group: { gap: spacing.sm },
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1, minWidth: 0, gap: spacing.xs, maxWidth: 320 },
  single: { maxWidth: 260 },
  postedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' },
  backRow: { minHeight: touchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'flex-start' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  thumb: { width: 56 },
  confirm: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#5A2A26',
    backgroundColor: colors.surface,
  },
  equal: { flexDirection: 'row', gap: spacing.md },
  equalButton: { flex: 1, minWidth: 0 },
  sheetArea: { ...StyleSheet.absoluteFill, backgroundColor: colors.background, zIndex: 10, padding: spacing.lg, justifyContent: 'center' },
  sheetAreaWide: { backgroundColor: colors.scrim, alignItems: 'center', padding: spacing.xl },
  sheet: { gap: spacing.md },
  sheetWide: {
    width: '100%',
    maxWidth: 520,
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  label: { fontFamily: fonts.bodySemiBold },
  pending: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
  },
  pendingText: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.text },
  compareSheet: { flex: 1 },
  // Wide: as tall as its content, up to the screen, then it scrolls (flex 0 would collapse it to nothing).
  compareWide: { flexGrow: 0, flexShrink: 1, maxWidth: 760, maxHeight: '100%' },
  compareBody: { gap: spacing.md },
  comparePair: { flexDirection: 'row', gap: spacing.md },
  compareHalf: { flex: 1, minWidth: 0, gap: spacing.xs },
});
