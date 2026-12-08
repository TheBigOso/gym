/**
 * Screen 1, Sign in (GYM-03, GYM-97, GYM-101, GYM-110, GYM-111, GYM-93, GYM-148).
 *
 * Switch off (the default): everything that needs the server is a stand-in. Pressing Sign in or Create account
 * lets the person in as a test user, and Apple, Google and Facebook only say they are not connected yet.
 * The checks and messages that need no server are real.
 *
 * Switch on (server wave 2, stream s6): the same screen calls Supabase auth through src/auth/server.ts. Email and
 * password, Create account, the email link, Forgot password, Apple, Google and Facebook (PKCE) are real. Which
 * step shows comes from the server: the profile name step while the account has no profile, the two-factor step
 * for the owner and developers at aal1 (src/auth/mfa.tsx), and Set a new password after a reset link. Once the
 * person is through, the screen sends them on (Home, or the ad on Free). The Test only box is hidden.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  assignNumber,
  emailProblem,
  messages,
  passwordRuleProblem,
  profileNameProblem,
} from '@/auth/rules';
import { Button, TextLink } from '@/components/button';
import { CheckBox } from '@/components/check-box';
import { TextField, type TextFieldHandle } from '@/components/text-field';
import { colors, fonts, spacing, type } from '@/constants/theme';
import { useScreenSize } from '@/hooks/use-screen-size';
import { href, screens } from '@/shell/routes';
import { getSession, setSession, useSession, type Session } from '@/state/session';

// The flag is read in place in each require condition below, not through serverBuild from @/server/gate: the
// build folds only a literal condition it can see right there, before it collects require() calls, so an imported
// (or even a local) serverBuild would leave the require (and supabase-js) in a switch-off bundle.

const taglinePhone = "Every exercise, animated in 3D. Log your sets and see what's working.";
const taglineShort = 'Every exercise, animated in 3D.';
const taglineMore = 'See which muscles work, log your sets in a couple of taps, and watch your numbers move.';

// The Test only box (GYM-93) is loaded only in test builds. A production build has neither the
// development mode nor the test flag, so this line is removed from it along with the whole file.
// To make a test build of the web app: EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web
const TestBox: typeof import('@/auth/test-box').TestBox | null =
  __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('@/auth/test-box').TestBox
    : null;

// Server builds only: the auth adapter and the two server-only steps. With the switch off the minifier drops these
// lines with everything behind them, so the bundle has no server code (check-sync.py step 4).
/* eslint-disable @typescript-eslint/no-require-imports */
const live: typeof import('@/auth/server') | null = process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('@/auth/server') : null;
const MfaStep: typeof import('@/auth/mfa').MfaStep | null = process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('@/auth/mfa').MfaStep : null;
const NewPasswordStep: typeof import('@/auth/new-password').NewPasswordStep | null = process.env.EXPO_PUBLIC_USE_SERVER === '1'
  ? require('@/auth/new-password').NewPasswordStep
  : null;
/* eslint-enable @typescript-eslint/no-require-imports */

type AuthServer = import('@/auth/server').AuthServer;
type AuthSnapshot = import('@/auth/server').AuthSnapshot;

/** The auth server when this build talks to the server at run time, else null (the stand-in screen). */
const auth: AuthServer | null = live && live.serverOn() ? live.authServer() : null;
auth?.start();

const noSubscribe = () => () => {};

function useAuthSnapshot(): AuthSnapshot | null {
  return useSyncExternalStore(
    auth ? auth.subscribe : noSubscribe,
    () => auth?.getSnapshot() ?? null,
    () => null
  );
}

/** Where a person goes once they are through every step (GYM-97): Home on Pro or on a no-ads day, else the ad. */
function goOnward(session: Session, toDeveloper: boolean) {
  if (toDeveloper && session.isDeveloper) {
    router.replace(href(screens.developer.path));
    return;
  }
  router.replace(href(session.plan === 'pro' || session.noAdsToday ? screens.home.path : screens.ad.path));
}

type Step = 'sign-in' | 'profile-name' | 'mfa' | 'new-password';

/** The step the server says this person is on, or null for the sign-in form. */
function serverStep(snap: AuthSnapshot | null): Step | null {
  if (!snap || snap.auth.status !== 'signed-in') return null;
  if (snap.recovering) return 'new-password';
  if (snap.stage === 'needs-profile') return 'profile-name';
  if (snap.stage === 'needs-two-factor') return 'mfa';
  return null;
}

export default function SignInScreen() {
  const size = useScreenSize();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [localStep, setStep] = useState<Step>('sign-in');
  const wide = size !== 'phone';
  const snap = useAuthSnapshot();
  const session = useSession();
  const params = useLocalSearchParams<{ step?: string; code?: string; error_description?: string }>();
  const [linkMessage, setLinkMessage] = useState<string | null>(
    auth && typeof params.error_description === 'string' ? params.error_description : null
  );
  const step: Step = auth ? (serverStep(snap) ?? 'sign-in') : localStep;
  const ready = snap?.stage === 'ready' && !snap.recovering;

  // Server builds: once the person is through every step (and session.ts has their facts), send them on.
  useEffect(() => {
    if (!auth || !ready || !session.signedIn) return;
    goOnward(getSession(), params.step === 'mfa');
  }, [ready, session.signedIn, params.step]);

  // Phones: an email link or Apple, Google or Facebook came back to gymbro://sign-in?code=... (the web page
  // finishes this by itself).
  useEffect(() => {
    if (!auth || Platform.OS === 'web' || typeof params.code !== 'string' || !params.code) return;
    void auth.exchangeCode(params.code).then((answer) => {
      if (!answer.ok) setLinkMessage(answer.message);
    });
  }, [params.code]);

  // The picture side takes about half the window and the form gets the rest, so a narrow tablet
  // or a computer window just over 1024 wide still leaves the form room (GYM-22).
  const heroWidth = size === 'desktop' ? Math.min(800, Math.round(width * 0.55)) : Math.min(520, Math.round(width * 0.45));
  const formWidth = width - heroWidth;
  const sidePadding = Math.max(spacing.xl, Math.min(size === 'desktop' ? 110 : 56, Math.round((formWidth - 420) / 2)));
  const compactHero = heroWidth < 400;

  const formPane = (
    <View
      style={[
        styles.formPane,
        wide && styles.formPaneWide,
        wide && { paddingHorizontal: sidePadding },
        !wide && styles.formPanePhone,
      ]}>
      {step === 'sign-in' ? (
        <SignInForm
          // A new message from a returned link starts the form again with it showing.
          key={linkMessage ?? ''}
          wide={wide}
          onNewAccount={() => setStep('profile-name')}
          startMessage={linkMessage}
        />
      ) : null}
      {step === 'profile-name' ? <ProfileNameStep onBack={() => setStep('sign-in')} /> : null}
      {step === 'mfa' && auth && MfaStep ? (
        <MfaStep
          start={auth.startTwoFactor}
          verify={auth.verifyTwoFactor}
          onSignOut={() => void auth.signOut()}
          onDone={() => undefined}
        />
      ) : null}
      {step === 'new-password' && auth && NewPasswordStep ? (
        <NewPasswordStep save={auth.setNewPassword} onSignOut={() => void auth.signOut()} />
      ) : null}
    </View>
  );

  // On a tablet or computer the picture panel stays put and only the form side scrolls.
  if (wide) {
    return (
      <View style={[styles.screen, styles.wideRow]} testID="screen-1">
        <View style={[styles.hero, { width: heroWidth }, compactHero && styles.heroCompact]}>
          <Text style={styles.wordmark}>gymbro</Text>
          <View style={styles.heroText}>
            <Text
              accessibilityRole="header"
              style={[styles.heroTitle, heroWidth > 600 && styles.heroTitleDesktop, compactHero && styles.heroTitleCompact]}
              testID="tagline">
              {taglineShort}
            </Text>
            <Text style={styles.heroMore}>{taglineMore}</Text>
          </View>
        </View>
        <ScrollView
          style={styles.formScroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.formScrollBody}>
          {formPane}
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      testID="screen-1">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scrollBody, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.phoneHead}>
          <Text style={[styles.wordmark, { fontSize: 44 }]}>gymbro</Text>
          <Text accessibilityRole="header" style={styles.phoneTagline} testID="tagline">
            {taglinePhone}
          </Text>
        </View>
        {formPane}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SignInForm({
  wide,
  onNewAccount,
  startMessage,
}: {
  wide: boolean;
  onNewAccount: () => void;
  startMessage?: string | null;
}) {
  const { plan } = useSession();
  const emailRef = useRef<TextFieldHandle>(null);
  const passwordRef = useRef<TextFieldHandle>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ageOk, setAgeOk] = useState(false);
  const [message, setMessage] = useState<{ text: string; problem: boolean } | null>(
    startMessage ? { text: startMessage, problem: true } : null
  );
  const busy = useRef(false);

  const say = (text: string, problem = true) => setMessage({ text, problem });

  /** Server builds: one call at a time; a refusal is shown, a note (for example "check your email") too. */
  const run = (work: () => Promise<import('@/auth/server').Outcome>, done?: () => void) => {
    if (busy.current) return;
    busy.current = true;
    void work()
      .then((answer) => {
        if (!answer.ok) say(answer.message);
        else if (answer.note) say(answer.note, false);
        else done?.();
      })
      .finally(() => {
        busy.current = false;
      });
  };

  const focusBox = (ref: { current: TextFieldHandle | null }) => ref.current?.focus();

  /** Where a person goes after any successful sign in (GYM-97). */
  const afterSignIn = () => {
    setSession({ signedIn: true });
    router.replace(href(plan === 'pro' ? screens.home.path : screens.ad.path));
  };

  const checkEmailAndPassword = (): boolean => {
    const emailMessage = emailProblem(email);
    if (emailMessage) {
      say(emailMessage);
      focusBox(emailRef);
      return false;
    }
    if (!password) {
      say(messages.passwordFirst);
      focusBox(passwordRef);
      return false;
    }
    return true;
  };

  const signIn = () => {
    if (!checkEmailAndPassword()) return;
    if (auth) {
      // The screen sends the person on once the server says they are through (see SignInScreen).
      run(() => auth.signIn(email, password), () => setMessage(null));
      return;
    }
    afterSignIn(); // Stand-in: the real check against the server comes with GYM-97.1.
  };

  const createAccount = () => {
    if (!checkEmailAndPassword()) return;
    const rule = passwordRuleProblem(password);
    if (rule) {
      say(rule);
      focusBox(passwordRef);
      return;
    }
    if (!ageOk) {
      say(messages.tickAge);
      return;
    }
    setMessage(null);
    if (auth) {
      // With a session back, the server's step (pick a profile name) shows by itself.
      run(() => auth.signUp(email, password));
      return;
    }
    onNewAccount(); // Stand-in: no confirm email yet. A new account goes on to pick a profile name.
  };

  const emailLink = () => {
    const problem = emailProblem(email);
    if (problem) {
      say(problem);
      focusBox(emailRef);
      return;
    }
    if (auth) {
      run(() => auth.sendSignInLink(email), () => say(messages.signInLinkSent, false));
      return;
    }
    say(messages.signInLinkSent + messages.standInNote, false);
  };

  const forgotPassword = () => {
    const problem = emailProblem(email);
    if (problem) {
      say(problem);
      focusBox(emailRef);
      return;
    }
    if (auth) {
      run(() => auth.sendPasswordReset(email), () => say(messages.passwordLinkSent, false));
      return;
    }
    say(messages.passwordLinkSent + messages.standInNote, false);
  };

  const notConnected = (which: string) =>
    say(`Continue with ${which} is not connected yet in this build.`, false);

  const continueWith = (provider: 'apple' | 'google' | 'facebook', which: string) => {
    if (auth) {
      run(() => auth.continueWith(provider));
      return;
    }
    notConnected(which);
  };

  const testSignIn = (workoutInProgress: boolean) => {
    // Test builds only: skips the ad and opens Home (GYM-93).
    setSession({ signedIn: true, workoutInProgress });
    router.replace(href(screens.home.path));
  };

  return (
    <View style={styles.form}>
      {wide ? (
        <Text accessibilityRole="header" style={styles.formTitle}>
          Sign in
        </Text>
      ) : null}
      <Button label="Continue with Apple" testID="continue-apple" onPress={() => continueWith('apple', 'Apple')} />
      <Button label="Continue with Google" testID="continue-google" onPress={() => continueWith('google', 'Google')} />
      <Button label="Continue with Facebook" testID="continue-facebook" onPress={() => continueWith('facebook', 'Facebook')} />
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={type.small}>or with email</Text>
        <View style={styles.dividerLine} />
      </View>
      <TextField
        ref={emailRef}
        label="Email"
        testID="email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        // Enter in either box does the same as Sign in (GYM-97). With the Password box empty it asks for it.
        blurOnSubmit={false} // keeps the cursor in the box when Enter finds a problem
        onSubmitEditing={signIn}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        testID="password"
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        // On a computer, pressing Enter in the Password box does the same as Sign in (GYM-22).
        blurOnSubmit={false}
        onSubmitEditing={signIn}
      />
      <View style={styles.messageRow}>
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          testID="sign-in-message"
          style={[styles.message, message && !message.problem && styles.messageNote]}>
          {message?.text ?? ''}
        </Text>
        <TextLink label="Forgot password?" testID="forgot-password" onPress={forgotPassword} />
      </View>
      <Button label="Sign in" variant="primary" testID="sign-in" onPress={signIn} />
      <CheckBox label="I am 13 or older" testID="age-ok" checked={ageOk} onChange={setAgeOk} />
      <View style={styles.linkRow}>
        <TextLink label="Create account" testID="create-account" onPress={createAccount} />
        <TextLink label="Email me a sign-in link" testID="email-link" onPress={emailLink} />
      </View>
      {TestBox && !auth ? (
        <TestBox onNewSession={() => testSignIn(false)} onCurrentSession={() => testSignIn(true)} />
      ) : null}
    </View>
  );
}

/**
 * The step a brand new user sees once: pick a profile name (GYM-94, GYM-111). Switch off: the number comes from the
 * app. Switch on: the server checks the name while typing (name_problem) and create_profile gives the number.
 */
function ProfileNameStep({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const saving = useRef(false);

  // Server builds: the server's own name check, a moment after typing stops.
  useEffect(() => {
    if (!auth || profileNameProblem(name) !== null) return;
    let current = true;
    const timer = setTimeout(() => {
      void auth.nameProblem(name).then((found) => {
        if (current && found) setProblem(found);
      });
    }, 400);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [name]);

  const save = () => {
    const found = profileNameProblem(name);
    if (found) {
      setProblem(found);
      return;
    }
    if (auth) {
      if (saving.current) return;
      saving.current = true;
      // A brand new user then goes straight to Home, with no ad on the first day (GYM-111): the screen sends them.
      void auth
        .createProfile(name)
        .then((answer) => {
          if (!answer.ok) setProblem(answer.message);
        })
        .finally(() => {
          saving.current = false;
        });
      return;
    }
    const clean = name.trim();
    setSession({
      signedIn: true,
      profileName: `${clean}#${assignNumber()}`,
      noAdsToday: true,
      workoutInProgress: false,
    });
    // A brand new user goes straight to Home, with no ad on the first day (GYM-111).
    router.replace(href(screens.home.path));
  };

  return (
    <View style={styles.form} testID="profile-name-step">
      <Text accessibilityRole="header" style={styles.formTitle}>
        Pick a profile name
      </Text>
      <Text style={type.small}>
        2 to 24 characters: letters, numbers, spaces and underscores. We add a number after it so your name is yours alone.
      </Text>
      <TextField
        label="Profile name"
        testID="profile-name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setProblem(null);
        }}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={save}
      />
      <Text accessibilityLiveRegion="polite" accessibilityRole="alert" testID="profile-name-message" style={styles.message}>
        {problem ?? ''}
      </Text>
      <Button label="Continue" variant="primary" testID="profile-name-continue" onPress={save} />
      <View style={styles.linkRow}>
        <TextLink
          label="Back to sign in"
          testID="profile-name-back"
          // Server builds: the account exists already, so going back means signing out of it.
          onPress={auth ? () => void auth.signOut() : onBack}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scrollBody: { flexGrow: 1 },
  wideRow: { flexDirection: 'row' },
  formScroll: { flex: 1, minWidth: 0 },
  formScrollBody: { flexGrow: 1, justifyContent: 'center' },
  wordmark: { fontFamily: fonts.displayBold, fontSize: 44, color: colors.text },
  phoneHead: { paddingHorizontal: spacing.xl - 4, paddingTop: spacing.xl, gap: spacing.lg },
  phoneTagline: { fontFamily: fonts.displaySemiBold, fontSize: 26, lineHeight: 30, color: colors.text },
  hero: {
    flexShrink: 0,
    backgroundColor: '#1B1F27',
    padding: 40,
    justifyContent: 'space-between',
  },
  heroCompact: { padding: spacing.xl },
  heroTitleCompact: { fontSize: 30, lineHeight: 33 },
  heroText: { gap: spacing.md },
  heroTitle: { fontFamily: fonts.displayBold, fontSize: 44, lineHeight: 46, color: colors.text },
  heroTitleDesktop: { fontSize: 56, lineHeight: 58 },
  heroMore: { fontFamily: fonts.body, fontSize: 18, color: '#E3E3E3', maxWidth: 480 },
  formPane: { minWidth: 0 },
  formPanePhone: { padding: spacing.xl - 4, paddingBottom: spacing.xxl },
  formPaneWide: { paddingHorizontal: 56, paddingVertical: spacing.xxl },
  form: { gap: spacing.md + 2, width: '100%' },
  formTitle: { fontFamily: fonts.displayBold, fontSize: 40, color: colors.text },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.xs },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  messageRow: { flexDirection: 'row', alignItems: 'center', minHeight: 40, gap: spacing.md },
  message: { flex: 1, minWidth: 0, fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 18, color: '#FFA35C' },
  messageNote: { color: colors.textMuted },
  linkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
});
