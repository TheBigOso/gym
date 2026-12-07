/**
 * The banner ad on Home (GYM-111, GYM-42, GYM-75, GYM-94): Free plan only.
 * A brand new person's first day has no ads. Remove ads opens the Go Pro page.
 * The ad itself comes from the ad service (GYM-42); a stand-in box shows its place.
 */

import { StyleSheet, Text, View } from 'react-native';

import { TextLink } from '@/components/button';
import { colors, fonts, radius, spacing, type } from '@/constants/theme';
import { useGoTo } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { useSession } from '@/state/session';

export function BannerAd() {
  const session = useSession();
  const goTo = useGoTo();
  if (session.plan === 'pro' || session.noAdsToday) return null;
  return (
    <View style={styles.box} testID="banner-ad">
      <View style={styles.tag}>
        <Text style={styles.tagText}>Ad</Text>
      </View>
      <Text style={[type.small, styles.body]}>An ad shows here.</Text>
      <TextLink label="Remove ads" testID="remove-ads" onPress={() => goTo(screens.goPro.path)} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  tag: { borderRadius: radius.sm, borderWidth: 1, borderColor: colors.textMuted, paddingHorizontal: 6, paddingVertical: 2 },
  tagText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.textMuted },
  body: { flex: 1 },
});
