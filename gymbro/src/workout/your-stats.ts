/**
 * The numbers behind Your stats on the Exercise page (GYM-84.2): the points the shared bar chart
 * (src/stats/bar-chart.tsx) draws, pounds as bars and reps as the line. The pounds and the reps of a point
 * always come from the same set. Pure functions with no app imports, so node runs your-stats.test.ts.
 */

export type LoggedSet = { weight: number; reps: number; done: boolean };

/** Last time's top set from the history, and how many days ago it was. */
export type LastTime = { weight: number; reps: number; daysAgo: number };

export type ChartPoint = { key: string; label: string; weight: number; reps: number };

/** The top set: the heaviest, and of equal weights the one with more reps. */
export function topSet<T extends { weight: number; reps: number }>(sets: readonly T[]): T | null {
  return sets.reduce<T | null>((best, set) => (!best || set.weight > best.weight || (set.weight === best.weight && set.reps > best.reps) ? set : best), null);
}

function ago(daysAgo: number): string {
  if (daysAgo <= 0) return 'Earlier today';
  if (daysAgo === 1) return 'Yesterday';
  return `${daysAgo}d ago`;
}

/**
 * The chart's points for a range of `days` (1 is today only):
 * - 1 day: one point per set checked off today, in set order (and last time's top set first when it was today).
 * - Longer: one point per session in the range, oldest first: last time's top set, then today's top set.
 * Each point's reps are the reps of the set whose weight it shows, so a bar and its dot describe the same set.
 */
export function chartPoints(days: number, last: LastTime | undefined, rows: readonly LoggedSet[]): ChartPoint[] {
  const points: ChartPoint[] = [];
  if (last && last.daysAgo >= 0 && last.daysAgo < days) points.push({ key: 'last', label: ago(last.daysAgo), weight: last.weight, reps: last.reps });
  if (days <= 1) {
    rows.forEach((row, index) => {
      if (row.done) points.push({ key: `set-${index + 1}`, label: `Set ${index + 1}`, weight: row.weight, reps: row.reps });
    });
    return points;
  }
  const best = topSet(rows.filter((row) => row.done));
  if (best) points.push({ key: 'today', label: 'Today', weight: best.weight, reps: best.reps });
  return points;
}

/** Sessions in the range: last time when it falls inside, and today once a set is checked off. */
export function sessionCount(days: number, last: LastTime | undefined, rows: readonly LoggedSet[]): number {
  const lastIn = last && last.daysAgo >= 0 && last.daysAgo < days ? 1 : 0;
  return lastIn + (rows.some((row) => row.done) ? 1 : 0);
}

/** Bodyweight when every point has no weight: the chart then shows reps as the bars and has no line. */
export function isBodyweight(points: readonly ChartPoint[]): boolean {
  return points.length > 0 && points.every((point) => point.weight === 0);
}
