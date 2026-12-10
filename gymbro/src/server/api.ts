/**
 * Calls the Rust api (server wave 2). Only server adapters (files named server.ts) and src/server import this.
 *
 * fetchApi(path, init):
 * - base address EXPO_PUBLIC_API_URL, set per EAS build profile in eas.json (GYM-246), cleaned by apiBaseUrl() below
 *   (no address, or an address that is not https: ApiError not_configured, nothing sent);
 * - Authorization: Bearer <the Supabase access token> when signed in;
 * - a JSON body when init.body is given, and x-client-id when init.clientId is given (reuse the same id on a
 *   retry so the server applies the request once);
 * - an error answer {"error": {"code", "message"}} becomes ApiError {status, code, message};
 * - no answer at all (no signal, server unreachable) becomes ApiError {status: 0, code: "offline"}.
 *
 * createApi() builds the same function from given parts, so node unit tests can pass a fake fetch and token.
 */

import type { ApiErrorBody, ApiErrorCode } from './contracts';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type ApiInit = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Sent as JSON. */
  body?: unknown;
  /** Sent as the x-client-id header. */
  clientId?: string;
  signal?: AbortSignal;
};

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body?: string; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
}>;

export type ApiParts = {
  baseUrl: () => string;
  accessToken: () => Promise<string | null>;
  fetch: FetchLike;
};

const FALLBACK_CODE: Record<number, ApiErrorCode> = {
  400: 'bad_request',
  401: 'unauthorized',
  402: 'needs_pro',
  403: 'forbidden',
  404: 'not_found',
  429: 'daily_limit',
  501: 'not_implemented',
  503: 'unavailable',
};

function errorFrom(status: number, text: string): ApiError {
  try {
    const body = JSON.parse(text) as Partial<ApiErrorBody>;
    if (body?.error && typeof body.error.code === 'string') {
      return new ApiError(status, body.error.code, String(body.error.message ?? ''));
    }
  } catch {
    // Not JSON (a proxy page, an empty answer): fall back to the status.
  }
  return new ApiError(status, FALLBACK_CODE[status] ?? (status >= 500 ? 'internal' : 'bad_request'), '');
}

/**
 * The api address as the app uses it (GYM-246): trimmed, without a trailing slash. Only https is used, except plain
 * http to this computer or a local network address (localhost, 127.0.0.1, 10.0.2.2 for the Android emulator,
 * 10.x, 192.168.x, 172.16 to 31.x), which only a local test build points at. Anything else gives '' (not
 * configured), so a typo in a build profile can never send a sign-in token in the clear.
 */
export function apiBaseUrl(raw: string | undefined): string {
  const value = (raw ?? '').trim().replace(/\/+$/, '');
  if (!value) return '';
  const match = /^(https?):\/\/([^/:?#]+)(:\d+)?(\/[^?#]*)?$/i.exec(value);
  if (!match) return '';
  if (match[1].toLowerCase() === 'https') return value;
  const host = match[2].toLowerCase();
  const local =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    /^10\.\d+\.\d+\.\d+$/.test(host) ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host);
  return local ? value : '';
}

export function createApi(parts: ApiParts) {
  return async function fetchApi<T>(path: string, init: ApiInit = {}): Promise<T> {
    const base = apiBaseUrl(parts.baseUrl());
    if (!base) throw new ApiError(0, 'not_configured', 'EXPO_PUBLIC_API_URL is not set or is not https');
    const headers: Record<string, string> = { Accept: 'application/json' };
    const token = await parts.accessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (init.clientId) headers['x-client-id'] = init.clientId;
    let body: string | undefined;
    if (init.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(init.body);
    }
    let answer: Awaited<ReturnType<FetchLike>>;
    try {
      answer = await parts.fetch(base + (path.startsWith('/') ? path : `/${path}`), {
        method: init.method ?? (body === undefined ? 'GET' : 'POST'),
        headers,
        body,
        signal: init.signal,
      });
    } catch (error) {
      throw new ApiError(0, 'offline', String(error));
    }
    const text = await answer.text().catch(() => '');
    if (!answer.ok) throw errorFrom(answer.status, text);
    return (text ? JSON.parse(text) : null) as T;
  };
}

/**
 * The app's fetchApi: the real fetch, EXPO_PUBLIC_API_URL and the Supabase session's access token.
 * EXPO_PUBLIC_API_URL must be read exactly as written here so Expo copies the build profile's value into the bundle.
 */
export const fetchApi = createApi({
  baseUrl: () => process.env.EXPO_PUBLIC_API_URL ?? '',
  accessToken: async () => {
    // Loaded on first use so this file stays loadable in node unit tests.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getSupabase } = require('./client') as typeof import('./client');
    const supabase = getSupabase();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  },
  fetch: (url, init) => fetch(url, init),
});
