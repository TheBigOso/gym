/**
 * Screen 9, Profile (GYM-66 and the tickets it cites). Where the person edits their name, private details,
 * body numbers and progress photos, chooses what friends and the world can see, and manages sign-in.
 * Phone and tablet: one column. Computer: two columns.
 */

import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useInert } from '@/hooks/use-inert';
import { useScreenSize } from '@/hooks/use-screen-size';
import { open } from '@/shell/navigate';
import { PlaceholderButton } from '@/shell/placeholder';
import { screens } from '@/shell/routes';
import { WorkoutSettingsSavedNote } from '@/workout-settings/saved-note';

import { BodyCard } from './body-card';
import { DetailsCard } from './details-card';
import { NameCard } from './name-card';
import { PhotosCard } from './photos-card';
import { QrSheet } from './qr-sheet';
import { NoticesCard, SettingsCard, SignInCard, SuggestionsCard } from './settings-card';
import { ContactsCard, FriendsCard, WorldCard } from './sharing-cards';

const testBuild = __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1';

export function ProfileScreen() {
  const size = useScreenSize();
  const [qr, setQr] = useState(false);
  const two = size === 'desktop';
  // While the QR sheet is open the page behind it cannot be reached by Tab, taps or screen readers.
  const behind = useInert(qr);

  const left = (
    <>
      <NameCard onShowQr={() => setQr(true)} />
      <DetailsCard />
      <BodyCard />
      <PhotosCard />
    </>
  );
  const right = (
    <>
      <FriendsCard />
      <WorldCard />
      <ContactsCard />
      <SettingsCard />
      <NoticesCard />
      <SignInCard />
      <SuggestionsCard />
    </>
  );

  return (
    <View style={styles.root} testID={`screen-${screens.profile.number}`}>
      <View ref={behind} style={styles.scroll}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.body, size !== 'phone' && styles.bodyWide]}
        aria-hidden={qr}
        testID="profile-scroll">
        <WorkoutSettingsSavedNote where={screens.profile.path} />
        {two ? (
          <View style={styles.columns}>
            <View style={styles.column}>{left}</View>
            <View style={styles.column}>{right}</View>
          </View>
        ) : (
          <View style={[styles.column, styles.single]}>
            {left}
            {right}
          </View>
        )}
        {testBuild ? (
          <View style={styles.testButtons}>
            {(['progressPhotos', 'workoutSettings', 'developer'] as const).map((key) => (
              <PlaceholderButton
                key={key}
                label={`Open ${screens[key].number} ${screens[key].name}`}
                testID={`open-${screens[key].number}`}
                onPress={() => open(screens[key].path)}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
      </View>
      {qr ? <QrSheet onClose={() => setQr(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  body: { padding: spacing.lg, paddingBottom: 120, gap: spacing.lg },
  bodyWide: { padding: spacing.xl, paddingBottom: 120 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg, width: '100%', maxWidth: 1200 },
  column: { flex: 1, minWidth: 0, gap: spacing.lg },
  single: { width: '100%', maxWidth: 720 },
  testButtons: { gap: spacing.sm, maxWidth: 720 },
});
