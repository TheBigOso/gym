/**
 * The network facts the model downloads need (GYM-241 finish), from @react-native-community/netinfo (already in the
 * app for the sync engine, src/sync/network.ts): connected or not, and Wi-Fi or mobile data. Only `isConnected` and
 * `type` are used, not `isInternetReachable`: a failed reachability check (for example a web page with no route to
 * the check address) must not stop downloads that would work; a failed request is the real test.
 * Started only in builds that download models, so test builds and builds with the server switch off add no listener.
 */

import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

import { networkKind, type Connection } from './model-core';

let now: Connection = { connected: null, kind: 'unknown' };
let stop: (() => void) | null = null;
let heard: () => void = () => {};
/**
 * Settles once netinfo has answered for the first time (or after 2 seconds, so a silent netinfo never blocks a
 * download), so the first download after the app opens on mobile data does not slip out before the network is known.
 * Made by watchModelNetwork, so builds that never watch start no timer.
 */
let first: Promise<void> = Promise.resolve();
export const networkKnown = () => first;

export function connectionOf(state: Pick<NetInfoState, 'isConnected' | 'type'>): Connection {
  return { connected: state.isConnected, kind: networkKind(state.type) };
}

/** The connection as last heard. */
export function currentConnection(): Connection {
  return now;
}

/** Starts listening once; `onChange` runs after every change of connected or kind. */
export function watchModelNetwork(onChange: () => void): void {
  if (stop) return;
  first = new Promise<void>((done) => {
    heard = done;
    setTimeout(done, 2000);
  });
  stop = NetInfo.addEventListener((state) => {
    heard();
    const next = connectionOf(state);
    if (next.connected === now.connected && next.kind === now.kind) return;
    now = next;
    onChange();
  });
}
