/**
 * Profile, Progress photos (GYM-12, GYM-66, GYM-172, GYM-174, GYM-175, GYM-176).
 * STAND-IN: no camera, photo library, upload or photo AI service exists yet. Add puts a clearly labelled
 * stand-in tile with today's date in the list on this device. Nothing leaves the device.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { colors, radius, spacing, type } from '@/constants/theme';
import { useScreenSize } from '@/hooks/use-screen-size';
import { open } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { useSession } from '@/state/session';

import { PhotoTile, poseLabel } from './photo-tile';
import { deletePhotos, getProfile, newId, setProfile, useProfile, type Pose } from './store';
import { Card, LockedCard, Message, PrivateTag, SmallButton, SwitchRow } from './ui';
import { dayText, today } from './units';

/** Adds today's stand-in photo for a pose, replacing today's photo of that pose if there is one. */
export function addTodayPhoto(pose: Pose) {
  const profile = getProfile();
  const day = today();
  const old = profile.photos.find((photo) => photo.pose === pose && photo.day === day);
  if (old) deletePhotos([old.id]);
  const latest = profile.weighIns[profile.weighIns.length - 1];
  setProfile({
    photos: [...getProfile().photos, { id: newId('p'), pose, day, weight: latest ? latest.weight : null }],
  });
}

export function PhotosCard() {
  const session = useSession();
  const profile = useProfile();
  const size = useScreenSize();
  const pro = session.plan === 'pro';
  const [locked, setLocked] = useState(false);
  const [message, setMessage] = useState('');
  const columns = size === 'phone' ? 3 : 4;
  const newestFirst = [...profile.photos].sort((a, b) => b.day - a.day);

  return (
    <Card title="Progress photos" testID="card-photos" right={<PrivateTag testID="photos-private" />}>
      <Text style={type.small} testID="photos-help">
        Your photos stay private unless you turn on Progress photos under What friends can see, or post one comparison on Progress photos.
      </Text>
      <SmallButton
        label="Add a progress photo"
        primary
        testID="add-photo"
        onPress={() => {
          addTodayPhoto('front');
          setMessage(`Stand-in Front photo added for ${dayText(today())}. The camera and photo library come in a later ticket.`);
        }}
      />
      <Message text={message} testID="photos-message" />
      {newestFirst.length === 0 ? (
        <Text style={type.small} testID="photos-empty">
          No progress photos yet.
        </Text>
      ) : (
        <View style={styles.grid} testID="photo-tiles">
          {newestFirst.map((photo) => (
            <View key={photo.id} style={[styles.cell, { width: `${100 / columns}%` }]} testID={`photo-${photo.id}`}>
              <PhotoTile photo={photo}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${poseLabel(photo.pose)} photo from ${dayText(photo.day)}`}
                  testID={`photo-remove-${photo.id}`}
                  onPress={() => {
                    deletePhotos([photo.id]);
                    setMessage(`Removed the ${poseLabel(photo.pose)} photo from ${dayText(photo.day)}.`);
                  }}
                  style={({ pressed }) => [styles.remove, pressed && { opacity: 0.7 }]}>
                  <Icon name="close" size={18} />
                </Pressable>
              </PhotoTile>
              <Text style={[type.label, styles.date]} numberOfLines={1}>
                {dayText(photo.day)}
              </Text>
            </View>
          ))}
        </View>
      )}
      <SmallButton
        label="Compare with my last photo"
        testID="compare-last"
        onPress={() => (pro ? open(screens.progressPhotos.path) : setLocked(true))}
      />
      {locked && !pro ? (
        <LockedCard testID="locked-compare" text="Go Pro to see your last photo next to today's and what changed." />
      ) : null}
      {pro ? (
        <SwitchRow
          label="Photo comparison permission"
          hint={
            profile.photoPermission === 'allowed'
              ? 'On: you allowed photos to be compared. Turn off to take it back.'
              : 'Off: no comparison runs. You are asked again before the next one.'
          }
          on={profile.photoPermission === 'allowed'}
          disabled={profile.photoPermission !== 'allowed'}
          onChange={() => {
            setProfile({ photoPermission: 'unasked' });
            setMessage('Permission taken back. No comparison runs until you allow it again.');
          }}
          testID="photo-permission"
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  cell: { padding: spacing.xs, gap: 4 },
  date: { textAlign: 'center' },
  remove: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: colors.line,
  },
});
