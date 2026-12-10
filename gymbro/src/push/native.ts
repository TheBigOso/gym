/**
 * Push notifications, the phone half (GYM-244). Binds src/push/core.ts to expo-notifications, expo-device,
 * expo-constants, AsyncStorage and the router. The two Supabase calls are in src/push/server.ts.
 *
 * THIS FILE IS IN A BUNDLE ONLY WHEN expo-notifications IS INSTALLED (not approved yet, Ryan 2026-12-09).
 * build-tools/inline-test-flag.js writes EXPO_PUBLIC_PUSH_PACKAGE as '1' when gymbro/node_modules/expo-notifications
 * exists and '' otherwise, and the two places that load this file (src/push/index.ts and src/auth/server.ts) test it
 * inline, so without the package the build drops their require() of this file and nothing here is compiled in.
 * It also needs the server switch: without a signed-in person there is nobody to send to.
 *
 * expo-notifications is loaded with require() and typed by the small Notifications type below, so `npx tsc` and
 * eslint pass before the package is installed. After install, the shapes below match expo-notifications 0.32+ (SDK 54
 * and later); docs/changes/GYM-244-push.md has the install steps.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { open } from '@/shell/navigate';
import { setSession } from '@/state/session';

import { createPush, pathFor, type Permission, type Push, type PushPhone, type Target } from './core';
import { pushServer } from './server';

/** The part of expo-notifications this file uses. */
type Notifications = {
  setNotificationHandler(handler: {
    handleNotification: () => Promise<{ shouldShowBanner: boolean; shouldShowList: boolean; shouldPlaySound: boolean; shouldSetBadge: boolean }>;
  }): void;
  setNotificationChannelAsync(id: string, channel: { name: string; importance: number; lightColor?: string }): Promise<unknown>;
  AndroidImportance: { HIGH: number };
  getPermissionsAsync(): Promise<{ granted: boolean; canAskAgain: boolean }>;
  requestPermissionsAsync(): Promise<{ granted: boolean; canAskAgain: boolean }>;
  getExpoPushTokenAsync(options: { projectId: string }): Promise<{ data: string }>;
  addNotificationResponseReceivedListener(listener: (response: Response) => void): { remove(): void };
  getLastNotificationResponseAsync(): Promise<Response | null>;
  addPushTokenListener(listener: (token: { data: unknown }) => void): { remove(): void };
};
type Response = { notification: { request: { content: { data?: unknown } } } };

function notifications(): Notifications {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('expo-notifications') as Notifications;
}

function projectId(): string {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? '';
}

const asPermission = (p: { granted: boolean; canAskAgain: boolean }): Permission => ({ granted: p.granted, canAskAgain: p.canAskAgain });
const dataOf = (response: Response | null): unknown => response?.notification.request.content.data ?? null;

function openTarget(target: Target) {
  // An exercise that is one of today's picks becomes the one on screen; any other is shown to view (Workout screen).
  if (target.screen === 'workout') setSession({ openedExercise: target.exerciseId });
  open(pathFor(target));
}

function phone(): PushPhone {
  const N = notifications();
  const platform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
  return {
    platform,
    isDevice: Device.isDevice,
    prepare: async () => {
      N.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
      });
      // Android 8 and later show nothing without a channel, and Android 13 asks only once one exists.
      if (platform === 'android') {
        await N.setNotificationChannelAsync('default', { name: 'Notices', importance: N.AndroidImportance.HIGH, lightColor: '#FF6B00' });
      }
    },
    getPermission: async () => asPermission(await N.getPermissionsAsync()),
    requestPermission: async () => asPermission(await N.requestPermissionsAsync()),
    getToken: async () => {
      const id = projectId();
      if (!id) throw new Error('no EAS project id in app.json');
      return (await N.getExpoPushTokenAsync({ projectId: id })).data;
    },
    onTap: (listener) => {
      N.addNotificationResponseReceivedListener((response) => listener(dataOf(response)));
    },
    lastTap: async () => dataOf(await N.getLastNotificationResponseAsync()),
    onTokenChange: (listener) => {
      // The device token changed; the Expo token is read again from it by core (getToken).
      N.addPushTokenListener(() => listener(''));
    },
    storage: {
      get: (key) => AsyncStorage.getItem(key),
      set: (key, value) => AsyncStorage.setItem(key, value),
      remove: (key) => AsyncStorage.removeItem(key),
    },
    open: openTarget,
  };
}

let instance: Push | null = null;

/** The app's one push helper, made on first use. */
export function push(): Push {
  instance ??= createPush(phone(), pushServer);
  return instance;
}

/** What src/auth/server.ts calls: after the account facts load with a profile, and before the session ends. */
export const pushHooks = {
  ready: (userId: string) => void push().ready(userId),
  beforeSignOut: () => push().beforeSignOut(),
};
