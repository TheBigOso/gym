/**
 * A fake photo picker for tests (GYM-94.4, GYM-12). Node unit tests (photo.test.ts) script its answers one by one;
 * test builds on the web pick one with the address (?picker=..., see picker.ts). Never used by a release build.
 * No run time imports apart from photo-core, so node runs it as it is.
 */

import type { PhotoPicker, PhotoPurpose, PhotoSource, PickedImage, PickFailure, PickHooks, PickResult } from './photo-core';

export type FakeAnswer =
  | { image: PickedImage; prepareMs?: number }
  | { fail: PickFailure; canAsk?: boolean }
  | ((source: PhotoSource, purpose: PhotoPurpose) => Promise<PickResult> | PickResult);

export class FakePicker implements PhotoPicker {
  readonly kind = 'fake' as const;
  readonly sources: readonly PhotoSource[];
  readonly calls: { source: PhotoSource; purpose: PhotoPurpose }[] = [];
  private answers: FakeAnswer[];
  /** Answer used once the scripted answers run out. */
  fallback: FakeAnswer | null;

  constructor(answers: FakeAnswer[] = [], sources: readonly PhotoSource[] = ['camera', 'library'], fallback: FakeAnswer | null = null) {
    this.answers = [...answers];
    this.sources = sources;
    this.fallback = fallback;
  }

  push(...answers: FakeAnswer[]) {
    this.answers.push(...answers);
  }

  async pick(source: PhotoSource, purpose: PhotoPurpose, hooks?: PickHooks): Promise<PickResult> {
    this.calls.push({ source, purpose });
    const answer = this.answers.shift() ?? this.fallback;
    if (!answer) return { ok: false, reason: 'canceled', source };
    if (typeof answer === 'function') return answer(source, purpose);
    if ('fail' in answer) return { ok: false, reason: answer.fail, source, canAsk: answer.canAsk };
    hooks?.preparing?.();
    if (answer.prepareMs) await new Promise((resolve) => setTimeout(resolve, answer.prepareMs));
    return { ok: true, image: answer.image };
  }
}
