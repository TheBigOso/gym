/**
 * Stats on the server (server wave 2, stream s8). store.ts loads this file only in a server build
 * (`process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('./server') : null`); every call still checks the switch and the sign-in at run time and
 * answers null when either is missing, so the screen keeps adding up the workouts it has on the device.
 * The logic is in ./adapter.ts (tested with a fake client in adapter.test.ts).
 */

import { currentUserId } from '@/server/auth';
import { getSupabase } from '@/server/client';

import * as adapter from './adapter';

function ready() {
  const userId = currentUserId();
  const client = getSupabase();
  if (!userId || !client) return null;
  return { userId, client: client as unknown as adapter.StatsClient };
}

export function isLive(): boolean {
  return ready() !== null;
}

export async function total(query: { days: number; unit: adapter.Units; today: string }, nameOf: (id: string) => string) {
  const parts = ready();
  return parts ? adapter.totalStats(parts.client, query, nameOf) : null;
}

export async function exercise(query: { exerciseId: string; days: number; unit: adapter.Units; today: string }, labelOf: (day: string) => string) {
  const parts = ready();
  return parts ? adapter.exerciseStats(parts.client, query, labelOf) : null;
}

export async function periods(query: { exerciseId: string; period: adapter.Period; unit: adapter.Units }) {
  const parts = ready();
  return parts ? adapter.exercisePeriods(parts.client, query) : null;
}

export async function ranges(query: { unit: adapter.Units; today: string }) {
  const parts = ready();
  return parts ? adapter.weightMovedByRange(parts.client, query) : null;
}

export async function bodyWeight() {
  const parts = ready();
  return parts ? adapter.latestBodyWeight(parts.client, parts.userId) : null;
}
