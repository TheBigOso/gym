/**
 * Height, weight and date helpers for Profile (GYM-165, GYM-166, GYM-202).
 * Values are kept exactly as typed with their unit, and converted only to show them,
 * so switching units and back never drifts (100 lb shows 100 lb again).
 */

export type Units = 'lb' | 'kg';

/** A height as typed: whole inches with one decimal (ft mode) or centimetres (cm mode). */
export type Height = { unit: 'in'; value: number } | { unit: 'cm'; value: number };
/** A weight as typed, with its unit. */
export type Weight = { unit: Units; value: number };

const CM_PER_IN = 2.54;
const KG_PER_LB = 0.45359237;

/** Allowed heights (GYM-166): 3 ft 0 to 8 ft 11, 91 to 272 cm. */
export const heightRange = { minIn: 36, maxIn: 107, minCm: 91, maxCm: 272 } as const;
/** Allowed body weights. The tickets only say "impossible"; this range is a stand-in (open question). */
export const weightRange = { minLb: 50, maxLb: 1000, minKg: 23, maxKg: 454 } as const;

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** "11.5" or "11", never "11.0". */
export function num(n: number): string {
  return String(round1(n));
}

export function heightMessage(units: Units): string {
  return units === 'lb'
    ? 'Height was not saved. Enter a height between 3 ft 0 and 8 ft 11.'
    : 'Height was not saved. Enter a height between 91 and 272 cm.';
}

/** The height shown in the picked units, such as "5 ft 11.5" or "180.5". */
export function heightText(height: Height | null, units: Units): string {
  if (!height) return '';
  if (units === 'kg') {
    return num(height.unit === 'cm' ? height.value : height.value * CM_PER_IN);
  }
  const inches = round1(height.unit === 'in' ? height.value : height.value / CM_PER_IN);
  const feet = Math.floor(inches / 12);
  return `${feet} ft ${num(inches - feet * 12)}`;
}

/**
 * Reads a typed height in the picked units. Returns null for anything empty, unreadable or out of range.
 * ft mode takes "5 ft 11.5", "5 11.5", "5'11.5", "5' 11\"" or "6 ft". cm mode takes "180" or "180.5".
 */
export function parseHeight(text: string, units: Units): Height | null {
  const clean = text.trim().toLowerCase();
  if (!clean) return null;
  if (units === 'kg') {
    const match = /^(\d{2,3}(?:\.\d)?)\s*(?:cm)?$/.exec(clean);
    if (!match) return null;
    const cm = Number(match[1]);
    if (cm < heightRange.minCm || cm > heightRange.maxCm) return null;
    return { unit: 'cm', value: cm };
  }
  const match = /^(\d)\s*(?:ft|feet|')?\s*(?:(\d{1,2}(?:\.\d)?)\s*(?:in|inches|"|'')?)?$/.exec(clean);
  if (!match) return null;
  const feet = Number(match[1]);
  const inches = match[2] === undefined ? 0 : Number(match[2]);
  if (inches >= 12) return null;
  const total = round1(feet * 12 + inches);
  if (total < heightRange.minIn || total > heightRange.maxIn) return null;
  return { unit: 'in', value: total };
}

export function sameHeight(a: Height | null, b: Height | null): boolean {
  return a?.unit === b?.unit && a?.value === b?.value;
}

/** A weight in the picked units, with one decimal digit when converted (GYM-202). */
export function weightValue(weight: Weight, units: Units): number {
  if (weight.unit === units) return weight.value;
  return round1(units === 'kg' ? weight.value * KG_PER_LB : weight.value / KG_PER_LB);
}

export function weightText(weight: Weight, units: Units): string {
  return `${num(weightValue(weight, units))} ${units}`;
}

/** Reads a typed body weight: digits with at most one decimal, inside the allowed range. */
export function parseWeight(text: string, units: Units): Weight | null {
  const clean = text.trim();
  if (!/^\d{1,4}(?:\.\d)?$/.test(clean)) return null;
  const value = Number(clean);
  const [min, max] = units === 'lb' ? [weightRange.minLb, weightRange.maxLb] : [weightRange.minKg, weightRange.maxKg];
  if (value < min || value > max) return null;
  return { unit: units, value };
}

export function weightMessage(units: Units): string {
  return units === 'lb'
    ? 'Weight was not logged. Enter a body weight between 50 and 1000 lb.'
    : 'Weight was not logged. Enter a body weight between 23 and 454 kg.';
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A day as a number of days since 1970 in the phone's own time zone, so "today" is the person's today. */
export function dayNumber(date = new Date()): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

/** "7 Dec 2026" for a day number. */
export function dayText(day: number): string {
  const date = new Date(day * 86400000);
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function today(): number {
  return dayNumber();
}
