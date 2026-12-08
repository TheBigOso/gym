/** Phones: the local store is an expo-sqlite database (GYM-18.6). Metro picks this file on iOS and Android. */

import { openDatabaseAsync } from 'expo-sqlite';

import type { LocalStore } from '../types';

import { SqliteStore } from './sqlite-store';

export function makeLocalStore(): LocalStore {
  return new SqliteStore(() => openDatabaseAsync('gymbro-sync.db'));
}
