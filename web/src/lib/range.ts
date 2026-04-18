// web/src/lib/range.ts
import dayjs from 'dayjs';

/**
 * Date range as YYYY-MM-DD strings (inclusive on both ends).
 */
export interface DateRange {
  from: string;
  to: string;
}

/**
 * Convert a YYYY-MM-DD string to a Date at 00:00:00 local time.
 */
export function startOfDay(dateStr: string): Date {
  return dayjs(dateStr).startOf('day').toDate();
}

/**
 * Convert a YYYY-MM-DD string to a Date at 00:00:00 of the FOLLOWING day.
 * Use as exclusive upper bound in `runAt: { gte: from, lt: nextDay(to) }`.
 */
export function nextDay(dateStr: string): Date {
  return dayjs(dateStr).add(1, 'day').startOf('day').toDate();
}

/**
 * Length of the range in days (inclusive). e.g. from=4/7, to=4/13 → 7.
 */
export function rangeLengthDays(range: DateRange): number {
  return dayjs(range.to).diff(dayjs(range.from), 'day') + 1;
}

/**
 * Compute the immediately-preceding range of equal length.
 * e.g. range=4/7..4/13 (7 days) → previous=3/31..4/6
 */
export function computePreviousRange(range: DateRange): DateRange {
  const len = rangeLengthDays(range);
  return {
    from: dayjs(range.from).subtract(len, 'day').format('YYYY-MM-DD'),
    to: dayjs(range.from).subtract(1, 'day').format('YYYY-MM-DD'),
  };
}

/**
 * Build the default range = "last 7 days including today".
 */
export function defaultRange(): DateRange {
  const today = dayjs();
  return {
    from: today.subtract(6, 'day').format('YYYY-MM-DD'),
    to: today.format('YYYY-MM-DD'),
  };
}

/**
 * Build a range = "last N days including today".
 */
export function lastNDays(n: number): DateRange {
  if (n < 1) throw new Error(`lastNDays requires n >= 1, got ${n}`);
  const today = dayjs();
  return {
    from: today.subtract(n - 1, 'day').format('YYYY-MM-DD'),
    to: today.format('YYYY-MM-DD'),
  };
}

/**
 * Compute delta and deltaPct between current and previous values.
 * Returns null deltaPct when previous is 0 (avoid +Inf).
 */
export function computeDelta(
  current: number | null,
  previous: number | null
): { delta: number | null; deltaPct: number | null } {
  if (current === null || previous === null) {
    return { delta: null, deltaPct: null };
  }
  const delta = current - previous;
  const deltaPct = previous === 0 ? null : Math.round((delta / previous) * 10000) / 100;
  return { delta: Math.round(delta * 100) / 100, deltaPct };
}
