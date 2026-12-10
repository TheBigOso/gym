/**
 * Joins the muscle highlight logic (src/exercises/muscle-highlight.ts, GYM-07.2) to a loaded model: finds the Studio
 * clay body, checks it is the body the masks were made from, keeps a copy of its own colours and tints the working
 * muscles in the app's orange. Loaded with the 3D player only.
 */

import * as THREE from 'three';

import { colors } from '@/constants/theme';
import activationJson from '@/data/muscle-activation.json';
import masksJson from '@/data/muscle-masks.json';
import { bodyMatches, makeTinter, planFor, type ActivationFile, type MaskFile } from '@/exercises/muscle-highlight';

const activation = activationJson as unknown as ActivationFile;
const maskFile = masksJson as unknown as MaskFile;

/** The highlight of one loaded model: call update every drawn frame (it only touches the GPU when the tint changes). */
export type ModelHighlight = { update: (t: number, on: boolean) => void };

type Attribute = { array: Float32Array; itemSize: number; count: number; needsUpdate: boolean };
type BodyMesh = {
  isSkinnedMesh?: boolean;
  material?: { name?: string; vertexColors?: boolean };
  geometry?: { attributes: Record<string, Attribute | undefined> };
};

/** True when the exercise has muscle data, so the player shows the Muscles toggle. */
export function hasHighlight(slug: string): boolean {
  return Boolean(planFor(slug, activation));
}

/** Sets up the highlight for a model, or returns null (no muscle data, or a body the masks do not fit): no change. */
export function prepareHighlight(scene: object, slug: string): ModelHighlight | null {
  const plan = planFor(slug, activation);
  if (!plan) return null;
  let body: BodyMesh | null = null;
  (scene as { traverse: (visit: (o: BodyMesh) => void) => void }).traverse((part) => {
    if (!body && part.isSkinnedMesh && part.material?.name === 'reprig_body') body = part;
  });
  const mesh = body as BodyMesh | null;
  const position = mesh?.geometry?.attributes.position;
  const color = mesh?.geometry?.attributes.color;
  if (!mesh || !position || !color || !mesh.material?.vertexColors || !(color.array instanceof Float32Array)) return null;
  if (!bodyMatches(position.array, position.count, maskFile)) return null;
  // Vertex colours are linear in three.js; THREE.Color turns the theme's sRGB orange into the same space.
  const orange = new THREE.Color(colors.accent);
  const base = color.array.slice();
  const tinter = makeTinter(plan, maskFile, base, color.array, [orange.r, orange.g, orange.b], color.itemSize);
  if (tinter.vertexCount === 0) return null;
  return {
    update(t, on) {
      if (tinter.update(t, on)) color.needsUpdate = true;
    },
  };
}
