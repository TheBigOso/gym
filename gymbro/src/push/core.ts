/**
 * Push notifications on the phone (GYM-244, for GYM-136 reply notices and GYM-200 Pro end notices): the plain logic,
 * with every phone and server call passed in, so a node test runs it (scripts/check-push.py).
 *
 * The phone side, in order:
 * - Sign in: when the phone already allows notifications, its Expo push token is saved for this person with the
 *   register_push_token database call (1070_notifications.sql). Signing in as someone else on the same phone moves
 *   the token. Nothing is asked at sign in or at app start.
 * - The right moment to ask: after the person posts a comment (a reply to it would notify them, GYM-136), once per
 *   phone; and whenever they switch a notice on under Profile, Notices (they asked for notices). Never at launch.
 * - Sign out: this phone's token row is removed while the session still works, so the next person on the phone
 *   gets no notices meant for the last one.
 * - A tap opens the right screen: a reply opens that exercise on Workout at its comments; a Pro end notice opens
 *   Go Pro. The worker writes what a tap needs in the notice's data (services/crates/worker/src/jobs/pushes.rs and
 *   notices.rs).
 * Only phones get pushes; the web does nothing here.
 */

/** Where a tap on a notification goes. */
export type Target =
  | { screen: 'workout'; exerciseId: string; commentId: string | null }
  | { screen: 'go-pro' };

/** The moments the app may ask for permission. */
export type Moment = 'comment' | 'notices';

export type Permission = { granted: boolean; canAskAgain: boolean };

/** The phone parts (expo-notifications, expo-device, storage, navigation), given by src/push/native.ts. */
export type PushPhone = {
  platform: 'ios' | 'android' | 'web';
  /** False on a simulator or emulator, which cannot get a push token. */
  isDevice: boolean;
  /** Sets up how notices show while the app is open, and the Android channel. Called once. */
  prepare: () => Promise<void>;
  getPermission: () => Promise<Permission>;
  requestPermission: () => Promise<Permission>;
  /** This phone's Expo push token. Throws when there is none (no project id, no network). */
  getToken: () => Promise<string>;
  /** Calls back with the notice's data when the person taps a notification. */
  onTap: (listener: (data: unknown) => void) => void;
  /** The notification that opened the app from closed, if any. */
  lastTap: () => Promise<unknown>;
  /** Calls back when the phone gives the app a new token. */
  onTokenChange: (listener: (token: string) => void) => void;
  storage: {
    get: (key: string) => Promise<string | null>;
    set: (key: string, value: string) => Promise<void>;
    remove: (key: string) => Promise<void>;
  };
  open: (target: Target) => void;
};

/** The two server calls, on the signed-in person's Supabase client. */
export type PushServer = {
  register: (token: string, platform: 'ios' | 'android') => Promise<boolean>;
  remove: (token: string) => Promise<void>;
};

export const TOKEN_KEY = 'gymbro.push.token';
export const ASKED_KEY = 'gymbro.push.asked';

const EXERCISE_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Where a notification's data says to go, or null when it names nothing the app knows (the tap just opens the app). */
export function targetFor(data: unknown): Target | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.kind === 'pro_ending') return { screen: 'go-pro' };
  if (d.kind === 'comment_reply' && typeof d.exercise_id === 'string' && EXERCISE_ID.test(d.exercise_id)) {
    const comment = typeof d.comment_id === 'string' && UUID.test(d.comment_id) ? d.comment_id : null;
    return { screen: 'workout', exerciseId: d.exercise_id, commentId: comment };
  }
  return null;
}

/** The path a target opens (the Workout screen reads ?jump=comments and scrolls to Comments). */
export function pathFor(target: Target): string {
  return target.screen === 'go-pro' ? '/go-pro' : '/workout?jump=comments';
}

export type Push = ReturnType<typeof createPush>;

export function createPush(phone: PushPhone, server: () => PushServer | null) {
  let userId: string | null = null;
  let registered: { userId: string; token: string } | null = null;
  let token: string | null = null;
  let started = false;
  let pendingTap: Target | null = null;
  let working: Promise<unknown> = Promise.resolve();

  const usable = () => phone.platform !== 'web' && phone.isDevice;

  /** One step at a time, so a sign in and an ask never register twice at once. */
  const serial = <T>(step: () => Promise<T>): Promise<T> => {
    const next = working.then(step, step);
    working = next.catch(() => undefined);
    return next;
  };

  async function register(): Promise<boolean> {
    const who = userId;
    const api = server();
    if (!who || !api || phone.platform === 'web') return false;
    let fresh: string;
    try {
      fresh = await phone.getToken();
    } catch {
      return false;
    }
    token = fresh;
    if (registered && registered.userId === who && registered.token === fresh) return true;
    const ok = await api.register(fresh, phone.platform).catch(() => false);
    if (!ok || userId !== who) return false;
    registered = { userId: who, token: fresh };
    await phone.storage.set(TOKEN_KEY, fresh).catch(() => undefined);
    return true;
  }

  function tapped(data: unknown) {
    const target = targetFor(data);
    if (!target) return;
    if (userId) phone.open(target);
    else pendingTap = target;
  }

  async function startOnce() {
    if (started) return;
    started = true;
    await phone.prepare().catch(() => undefined);
    phone.onTap(tapped);
    phone.onTokenChange((next) => {
      if (next !== token) void serial(register);
    });
    const first = await phone.lastTap().catch(() => null);
    if (first) tapped(first);
  }

  return {
    /** The person is signed in with a profile (called on every account refresh; repeats cost nothing). */
    ready(who: string): Promise<boolean> {
      if (!usable()) return Promise.resolve(false);
      userId = who;
      return serial(async () => {
        await startOnce();
        if (pendingTap && userId) {
          const target = pendingTap;
          pendingTap = null;
          phone.open(target);
        }
        const permission = await phone.getPermission().catch(() => ({ granted: false, canAskAgain: false }));
        return permission.granted ? register() : false;
      });
    },

    /**
     * A moment to ask (see the top of this file). Answers 'granted' (token saved), 'denied', or 'skipped' (web,
     * simulator, signed out, or already asked once for a comment).
     */
    askAt(moment: Moment): Promise<'granted' | 'denied' | 'skipped'> {
      if (!usable() || !userId) return Promise.resolve('skipped');
      return serial(async () => {
        const now = await phone.getPermission().catch(() => ({ granted: false, canAskAgain: false }));
        if (now.granted) return (await register()) ? 'granted' : 'skipped';
        if (!now.canAskAgain) return 'denied';
        if (moment === 'comment' && (await phone.storage.get(ASKED_KEY).catch(() => null))) return 'skipped';
        await phone.storage.set(ASKED_KEY, '1').catch(() => undefined);
        const answer = await phone.requestPermission().catch(() => ({ granted: false, canAskAgain: false }));
        if (!answer.granted) return 'denied';
        return (await register()) ? 'granted' : 'skipped';
      });
    },

    /** Before the session ends: remove this phone's token so the last person's notices stop here. */
    beforeSignOut(): Promise<void> {
      const api = server();
      userId = null;
      pendingTap = null;
      return serial(async () => {
        const mine = token ?? (await phone.storage.get(TOKEN_KEY).catch(() => null));
        registered = null;
        if (mine && api) await api.remove(mine).catch(() => undefined);
        await phone.storage.remove(TOKEN_KEY).catch(() => undefined);
      });
    },
  };
}
