/**
 * The banner ad (GYM-42.5, GYM-111, GYM-42, GYM-75, GYM-94): Free plan only, in three spots: Home after the muscle
 * groups, the exercise list (Pick exercises), and low on the Exercise page (below Why it works). Never inside the
 * set logger, never over the tab bar.
 * A brand new person's first day has no ads, Pro has none at all. Remove ads opens the Go Pro page.
 *
 * Size: a standard AdMob size picked from the screen size and the width the spot really has (ads-core.ts
 * bannerSizeFor): 320 by 50 on phones, 468 by 60 or 728 by 90 on tablets and desktops.
 * Content: the real AdMob banner on phones once the ad module is installed (ads.ts); otherwise, and always on the
 * web, a placeholder box in the same frame. If the real ad fails to load, the whole banner goes away.
 * Server build (server wave 2): ad_status() says whether banners show today (banners off on a new account's
 * first day and for Pro).
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';

import { TextLink } from '@/components/button';
import { colors, fonts, radius, spacing, type } from '@/constants/theme';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useGoTo } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { ads, type BannerSpot } from '@/plan/ads';
import { bannerContent, bannerShows, bannerSizeFor } from '@/plan/ads-core';
import { refreshBannerRule, usePlanState } from '@/plan/plan-store';
import { useSession } from '@/state/session';

export function BannerAd({ spot }: { spot: BannerSpot }) {
  const session = useSession();
  const goTo = useGoTo();
  const plan = usePlanState();
  const screen = useScreenSize();
  const window = useWindowDimensions();
  // The width the spot really has, once measured; until then the window width.
  const [width, setWidth] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  // Server build: learn today's banner rule once a banner spot shows. Does nothing with the switch off.
  useEffect(() => {
    refreshBannerRule();
  }, []);
  if (!bannerShows({ plan: session.plan, noAdsToday: session.noAdsToday, bannersOff: plan.bannersOff })) return null;

  const request = ads.request('banner');
  const content = bannerContent(ads, request, failed);
  if (content === 'none') return null;
  const size = bannerSizeFor(screen, width ?? window.width - 2 * spacing.lg);
  const Native = ads.Banner;

  const onLayout = (e: LayoutChangeEvent) => {
    // The frame's room: the box less its padding and border on both sides.
    const w = Math.round(e.nativeEvent.layout.width) - 2 * (spacing.sm + 1);
    if (w > 0 && w !== width) setWidth(w);
  };

  return (
    <View style={styles.box} testID="banner-ad" onLayout={onLayout} accessibilityLabel="Ad">
      <View style={styles.topRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>Ad</Text>
        </View>
        <TextLink label="Remove ads" testID="remove-ads" onPress={() => goTo(screens.goPro.path)} />
      </View>
      <View
        style={[styles.frame, { width: size.width, height: size.height }, content === 'placeholder' && styles.placeholder]}
        testID="banner-ad-frame"
        // Web only: data-spot and data-size, for the screen checks.
        {...({ dataSet: { spot, size: size.key } } as object)}>
        {content === 'native' && Native && request ? (
          <Native request={request} size={size} onFailed={() => setFailed(true)} />
        ) : (
          <Text style={[type.small, styles.center]} numberOfLines={1}>
            An ad shows here.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  topRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: 44 },
  tag: { borderRadius: radius.sm, borderWidth: 1, borderColor: colors.textMuted, paddingHorizontal: 6, paddingVertical: 2 },
  tagText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.textMuted },
  // maxWidth keeps a 320 wide banner inside a 320 wide phone with padding (no sideways scroll).
  frame: { maxWidth: '100%', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  placeholder: { borderRadius: radius.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line },
  center: { textAlign: 'center' },
});
