/**
 * Photo picking and upload, the parts with no platform in them (GYM-94.4 profile picture, GYM-12 progress photos).
 *
 * This file has no run time imports, so node unit tests run it as it is (photo.test.ts) and it adds nothing to a
 * bundle by itself. The platform parts plug in through the PhotoPicker interface:
 * - picker-web.ts: a plain file input and a canvas (works today, no package);
 * - picker-native.ts: expo-image-picker (waits for Ryan's approval; compiled out until the package is installed);
 * - picker-fake.ts: scripted answers for tests.
 *
 * The flow for one photo: choose a source (camera or library), pick, get it ready (crop a profile picture to a
 * square, shrink, compress until it is under the limit), upload, then saved or failed. A failed upload keeps the
 * ready photo, so Try again sends it again without asking the person to pick it again.
 */

export type PhotoPurpose = 'avatar' | 'progress';
export type PhotoSource = 'camera' | 'library';

/** A picked image: a file address the platform can read, its type, and (once it is ready) its size in bytes. */
export type PickedImage = { uri: string; mimeType?: string | null; width?: number; height?: number; size?: number };

/** The avatars bucket's file_size_limit (supabase/migrations/10020_avatars_bucket.sql): 2 MB. */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
/** Progress photos: the bucket has no limit of its own yet, so the app keeps them under 4 MB (its own choice). */
export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;
/** A profile picture is saved as a square this many pixels wide (shown at 64 px, so this is sharp on any screen). */
export const AVATAR_SIDE = 512;
/** A progress photo's longer side is at most this many pixels. */
export const PHOTO_LONG_SIDE = 1600;
/** The types the buckets take. Anything else the platform can open is turned into a JPEG. */
export const BUCKET_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function maxBytes(purpose: PhotoPurpose): number {
  return purpose === 'avatar' ? AVATAR_MAX_BYTES : PHOTO_MAX_BYTES;
}

export function megabytes(bytes: number): string {
  return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`;
}

// ---- picking ------------------------------------------------------------------------------------------------

/**
 * Why a pick gave no photo:
 * - canceled: the person closed the camera, the library or the file window;
 * - denied: the person (or a setting) said no to the camera or the photos; `canAsk` false means the phone will
 *   not ask again, so only the phone's settings can turn it back on;
 * - unavailable: this build or device has no way to pick (no package yet, no camera on this device);
 * - bad_type: not a picture the app can open;
 * - too_big: still over the limit after shrinking and compressing;
 * - failed: anything else.
 */
export type PickFailure = 'canceled' | 'denied' | 'unavailable' | 'bad_type' | 'too_big' | 'failed';

export type PickResult =
  | { ok: true; image: PickedImage }
  | { ok: false; reason: PickFailure; source?: PhotoSource; canAsk?: boolean };

export type PickHooks = {
  /** Called once the person has picked, while the photo is cropped, shrunk and compressed. */
  preparing?: () => void;
};

export interface PhotoPicker {
  /** Which build this is: 'web' (file input), 'native' (expo-image-picker), 'test' or 'fake'. */
  readonly kind: 'web' | 'native' | 'test' | 'fake';
  /** The sources this picker offers. One source: no "camera or library" question is asked. */
  readonly sources: readonly PhotoSource[];
  /** Asks for a photo and gets it ready for upload (square for an avatar, shrunk, compressed, under the limit). */
  pick(source: PhotoSource, purpose: PhotoPurpose, hooks?: PickHooks): Promise<PickResult>;
}

/** The plain words for a pick that gave no photo. Canceled says nothing changed. */
export function pickMessage(result: Exclude<PickResult, { ok: true }>, purpose: PhotoPurpose, sources: readonly PhotoSource[] = []): string {
  const what = purpose === 'avatar' ? 'profile picture' : 'photo';
  switch (result.reason) {
    case 'canceled':
      return `No ${what} chosen. Nothing changed.`;
    case 'denied': {
      const camera = result.source === 'camera';
      const other = camera ? sources.includes('library') : sources.includes('camera');
      const thing = camera ? 'the camera' : 'your photos';
      const fix = result.canAsk === false ? `Turn on ${camera ? 'Camera' : 'Photos'} for gymbro in your phone's settings.` : `Allow ${thing} when gymbro asks.`;
      const instead = other ? (camera ? ' Or choose one from your library.' : ' Or take one with the camera.') : '';
      return `gymbro cannot use ${thing}. ${fix}${instead}`;
    }
    case 'unavailable':
      return result.source === 'camera' ? 'This device has no camera gymbro can use. Choose a photo from your library.' : 'Choosing a photo is not set up in this build yet.';
    case 'bad_type':
      return 'That file is not a picture gymbro can open. Pick a JPEG, PNG or WebP picture.';
    case 'too_big':
      return `That picture is still over ${megabytes(maxBytes(purpose))} after shrinking it. Pick another one.`;
    default:
      return `Something went wrong choosing the ${what}. Try again.`;
  }
}

// ---- getting a photo ready ----------------------------------------------------------------------------------

export type Rect = { x: number; y: number; width: number; height: number };

/** The part of the picture that is kept: the middle square for a profile picture, all of it for a progress photo. */
export function cropRect(width: number, height: number, purpose: PhotoPurpose): Rect {
  if (purpose === 'progress') return { x: 0, y: 0, width, height };
  const side = Math.min(width, height);
  return { x: Math.floor((width - side) / 2), y: Math.floor((height - side) / 2), width: side, height: side };
}

/** The size it is saved at: never made larger, a profile picture at most AVATAR_SIDE square, a photo at most PHOTO_LONG_SIDE long. */
export function outputSize(crop: Rect, purpose: PhotoPurpose): { width: number; height: number } {
  const limit = purpose === 'avatar' ? AVATAR_SIDE : PHOTO_LONG_SIDE;
  const scale = Math.min(1, limit / Math.max(crop.width, crop.height));
  return { width: Math.max(1, Math.round(crop.width * scale)), height: Math.max(1, Math.round(crop.height * scale)) };
}

/** JPEG qualities tried in order, best first. */
export const QUALITIES = [0.86, 0.78, 0.7, 0.6, 0.5] as const;
/** Each round that is still too big shrinks the picture by this much, down to MIN_SIDE on its longer side. */
export const SHRINK = 0.75;
export const MIN_SIDE = 256;

export type Encoded = { size: number };
/** Draws `crop` of the source at width x height and encodes it as a JPEG at `quality` (0 to 1). */
export type Encoder<T extends Encoded> = (crop: Rect, width: number, height: number, quality: number) => Promise<T>;

export type FitResult<T extends Encoded> =
  | { ok: true; out: T; width: number; height: number; quality: number; tries: number }
  | { ok: false; reason: 'too_big'; tries: number };

/**
 * Crops, shrinks and compresses until the file is under the limit: every quality at the first size, then a
 * smaller size, and so on down to MIN_SIDE. A picture that is already small enough is still re-encoded once, which
 * also drops its location and camera details.
 */
export async function fitImage<T extends Encoded>(
  source: { width: number; height: number },
  purpose: PhotoPurpose,
  encode: Encoder<T>,
  limit = maxBytes(purpose)
): Promise<FitResult<T>> {
  const crop = cropRect(source.width, source.height, purpose);
  let { width, height } = outputSize(crop, purpose);
  let tries = 0;
  for (;;) {
    for (const quality of QUALITIES) {
      tries += 1;
      const out = await encode(crop, width, height, quality);
      if (out.size <= limit) return { ok: true, out, width, height, quality, tries };
    }
    if (Math.max(width, height) <= MIN_SIDE) return { ok: false, reason: 'too_big', tries };
    const scale = Math.max(SHRINK, MIN_SIDE / Math.max(width, height));
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }
}

/** True for a type the platform can usually open (the buckets' three, plus the phone formats that get re-encoded). */
export function canOpenType(mimeType: string | null | undefined, name = ''): boolean {
  const type = (mimeType ?? '').toLowerCase();
  if (type) return type.startsWith('image/') && type !== 'image/svg+xml';
  return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(name);
}

// ---- the upload flow ----------------------------------------------------------------------------------------

export type UploadPhase = 'idle' | 'choosing' | 'preparing' | 'review' | 'uploading' | 'saved' | 'failed';

export type UploadAnswer = { ok: true; message: string } | { ok: false; message: string; code?: string };

export type UploadState = {
  phase: UploadPhase;
  /** The line shown for this phase ('' when idle). */
  message: string;
  /** The ready photo, kept for Review and Try again. */
  image: PickedImage | null;
  /** Failed only: Try again sends the same ready photo again. */
  canRetry: boolean;
  /** Failed only: picking again from the other source may help (denied or no camera). */
  otherSource: PhotoSource | null;
};

export const IDLE: UploadState = { phase: 'idle', message: '', image: null, canRetry: false, otherSource: null };

/** The busy lines, in plain words. */
export function phaseMessage(phase: UploadPhase, purpose: PhotoPurpose): string {
  const what = purpose === 'avatar' ? 'picture' : 'photo';
  if (phase === 'choosing') return `Choose a ${what}.`;
  if (phase === 'preparing') return `Getting your ${what} ready...`;
  if (phase === 'review') return purpose === 'avatar' ? 'This is how your picture will look. Save it?' : 'Save this photo?';
  if (phase === 'uploading') return `Uploading your ${what}...`;
  return '';
}

export function busy(phase: UploadPhase): boolean {
  return phase === 'choosing' || phase === 'preparing' || phase === 'uploading';
}

/** Codes from an upload that sending the same file again will not fix. */
const FINAL_CODES = new Set(['needs_pro', 'bad_image', 'too_big', 'not_signed_in', 'signed_out']);

export type FlowParts = {
  picker: PhotoPicker;
  purpose: PhotoPurpose;
  upload: (image: PickedImage) => Promise<UploadAnswer>;
  onState: (state: UploadState) => void;
  /** Stop after picking and show the photo first (the profile picture shows its square crop). */
  review?: boolean;
  /** Frees a picked file the app made itself (a web blob address) once it is no longer needed. */
  release?: (image: PickedImage) => void;
};

/**
 * One photo upload as a small state machine. The screen keeps the state it is given in onState, and calls
 * start(source), confirm() after Review, retry() after a failed upload, or reset().
 */
export function createPhotoFlow(parts: FlowParts) {
  let state: UploadState = IDLE;
  let run = 0;
  const set = (next: UploadState) => {
    state = next;
    parts.onState(next);
  };
  const other = (source: PhotoSource | undefined): PhotoSource | null => {
    const want: PhotoSource = source === 'camera' ? 'library' : 'camera';
    return parts.picker.sources.includes(want) ? want : null;
  };
  const drop = (image: PickedImage | null) => {
    if (image) parts.release?.(image);
  };

  async function send(image: PickedImage, mine: number): Promise<UploadState> {
    set({ ...IDLE, phase: 'uploading', message: phaseMessage('uploading', parts.purpose), image });
    let answer: UploadAnswer;
    try {
      answer = await parts.upload(image);
    } catch {
      answer = { ok: false, message: 'Something went wrong on our side. Try again in a minute.' };
    }
    if (mine !== run) return state;
    if (answer.ok) {
      drop(image);
      set({ ...IDLE, phase: 'saved', message: answer.message });
    } else {
      const retry = !FINAL_CODES.has(answer.code ?? '');
      if (!retry) drop(image);
      set({ ...IDLE, phase: 'failed', message: answer.message, image: retry ? image : null, canRetry: retry });
    }
    return state;
  }

  return {
    get state() {
      return state;
    },
    async start(source: PhotoSource): Promise<UploadState> {
      if (busy(state.phase)) return state;
      drop(state.image);
      const mine = ++run;
      set({ ...IDLE, phase: 'choosing', message: phaseMessage('choosing', parts.purpose) });
      let picked: PickResult;
      try {
        picked = await parts.picker.pick(source, parts.purpose, {
          preparing: () => {
            if (mine === run) set({ ...IDLE, phase: 'preparing', message: phaseMessage('preparing', parts.purpose) });
          },
        });
      } catch {
        picked = { ok: false, reason: 'failed', source };
      }
      if (mine !== run) return state;
      if (!picked.ok) {
        if (picked.reason === 'canceled') {
          set({ ...IDLE, message: pickMessage(picked, parts.purpose) });
          return state;
        }
        const otherSource = picked.reason === 'denied' || (picked.reason === 'unavailable' && source === 'camera') ? other(picked.source ?? source) : null;
        set({ ...IDLE, phase: 'failed', message: pickMessage({ ...picked, source: picked.source ?? source }, parts.purpose, parts.picker.sources), otherSource });
        return state;
      }
      if (parts.review) {
        set({ ...IDLE, phase: 'review', message: phaseMessage('review', parts.purpose), image: picked.image });
        return state;
      }
      return send(picked.image, mine);
    },
    async confirm(): Promise<UploadState> {
      if (state.phase !== 'review' || !state.image) return state;
      return send(state.image, ++run);
    },
    async retry(): Promise<UploadState> {
      if (state.phase !== 'failed' || !state.canRetry || !state.image) return state;
      return send(state.image, ++run);
    },
    reset() {
      run += 1;
      drop(state.image);
      set(IDLE);
    },
  };
}

export type PhotoFlow = ReturnType<typeof createPhotoFlow>;

// ---- comparing two photos -----------------------------------------------------------------------------------

/** Days between two photos and the body weight change, in the person's units ("-2.8 lb", "+1 kg", "no change"). */
export function changeSummary(
  last: { day: number; weight: { unit: 'lb' | 'kg'; value: number } | null },
  now: { day: number; weight: { unit: 'lb' | 'kg'; value: number } | null },
  units: 'lb' | 'kg'
): { days: number; daysText: string; weightText: string } {
  const days = now.day - last.day;
  const daysText = days === 1 ? '1 day apart' : `${days} days apart`;
  if (!last.weight || !now.weight) return { days, daysText, weightText: 'Body weight change: not known (a weight was not logged)' };
  const kgPerLb = 0.45359237;
  const inUnits = (w: { unit: 'lb' | 'kg'; value: number }) => (w.unit === units ? w.value : units === 'kg' ? w.value * kgPerLb : w.value / kgPerLb);
  const change = Math.round((inUnits(now.weight) - inUnits(last.weight)) * 10) / 10;
  const weightText = change === 0 ? 'Body weight change: no change' : `Body weight change: ${change > 0 ? '+' : '-'}${Math.abs(change)} ${units}`;
  return { days, daysText, weightText };
}
