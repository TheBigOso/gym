/**
 * GYM-247: the Privacy policy (screen 1a, /privacy) and Terms of use (screen 1b, /terms).
 *
 * Reachable from Sign in (signed out too) and from Profile. Drawn with no frame, like Sign in, with its own Back
 * button: back to where the person came from, or, opened straight from its address, to Profile when signed in and
 * to Sign in when not. `?from=profile` or `?from=sign-in` says where Back goes when there is no history.
 *
 * DRAFT: the text in ./text.ts is waiting on Ryan and a lawyer. While `legalDraft` is true the DRAFT banner shows.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TextLink } from '@/components/button';
import { Icon } from '@/components/icon';
import { colors, fonts, radius, spacing, touchTarget, type } from '@/constants/theme';
import { useScreenSize } from '@/hooks/use-screen-size';
import { href, screens } from '@/shell/routes';
import { useSession } from '@/state/session';

import { draftBanner, legalDoc, legalDraft, type LegalSection } from './text';

export function LegalScreen({ which }: { which: 'privacy' | 'terms' }) {
  const doc = legalDoc(which);
  const other = legalDoc(which === 'privacy' ? 'terms' : 'privacy');
  const info = which === 'privacy' ? screens.privacy : screens.terms;
  const otherInfo = which === 'privacy' ? screens.terms : screens.privacy;
  const { from } = useLocalSearchParams<{ from?: string }>();
  const session = useSession();
  const size = useScreenSize();
  const insets = useSafeAreaInsets();

  // Where Back lands when there is no history to go back through (opened straight from its address).
  const home = session.signedIn && from !== 'sign-in' ? screens.profile : screens.signIn;
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(href(home.path));
  };
  const openOther = () => {
    // Replace, so Back from the other page still returns to where the person started.
    router.replace(href(`${otherInfo.path}?from=${from ?? (session.signedIn ? 'profile' : 'sign-in')}`));
  };

  return (
    <View style={styles.root} testID={`screen-${info.number}`}>
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          testID="legal-back"
          onPress={goBack}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="back" size={20} />
          <Text numberOfLines={1} style={type.bodyBold}>
            Back
          </Text>
        </Pressable>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.body, size !== 'phone' && styles.bodyWide, { paddingBottom: insets.bottom + 64 }]}
        testID="legal-scroll">
        <View style={styles.column}>
          {legalDraft ? (
            <View style={styles.draft} testID="legal-draft" role="note" aria-label={`DRAFT. ${draftBanner}`}>
              <Text style={styles.draftTitle}>DRAFT</Text>
              <Text style={styles.draftText}>{draftBanner}</Text>
            </View>
          ) : null}
          <Text accessibilityRole="header" aria-level={1} style={styles.title} testID="legal-title">
            {doc.title}
          </Text>
          <Text style={type.small} testID="legal-updated">
            {doc.updated}
          </Text>
          <Text style={styles.para} testID="legal-intro">
            {doc.intro}
          </Text>
          {doc.sections.map((section) => (
            <Section key={section.id} section={section} />
          ))}
          <View style={styles.footer}>
            <TextLink label={`Read the ${other.title.toLowerCase()}`} testID="legal-other" onPress={openOther} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Section({ section }: { section: LegalSection }) {
  return (
    <View style={styles.section} testID={`legal-section-${section.id}`} nativeID={Platform.OS === 'web' ? section.id : undefined}>
      <Text accessibilityRole="header" aria-level={2} style={type.heading}>
        {section.heading}
      </Text>
      {section.body.map((line, i) =>
        line.startsWith('- ') ? (
          <View key={i} style={styles.bulletRow}>
            <Text style={styles.bullet} aria-hidden>
              {'•'}
            </Text>
            <Text style={[styles.para, styles.bulletText]}>{line.slice(2)}</Text>
          </View>
        ) : (
          <Text key={i} style={styles.para}>
            {line}
          </Text>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  top: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.line, flexDirection: 'row' },
  back: {
    minHeight: touchTarget,
    minWidth: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.7 },
  scroll: { flex: 1 },
  body: { padding: spacing.lg, alignItems: 'center' },
  bodyWide: { padding: spacing.xl },
  column: { width: '100%', maxWidth: 760, gap: spacing.md },
  draft: {
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    gap: spacing.xs,
  },
  draftTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.accent, letterSpacing: 1 },
  draftText: { ...type.bodyBold },
  title: { ...type.title, fontSize: 32 },
  section: { gap: spacing.sm, marginTop: spacing.md },
  para: { ...type.body, lineHeight: 23 },
  bulletRow: { flexDirection: 'row', gap: spacing.sm },
  bullet: { ...type.body, color: colors.accent, lineHeight: 23 },
  bulletText: { flex: 1, minWidth: 0 },
  footer: { marginTop: spacing.lg, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
});
