// web/src/lib/queries.ts
import { prisma } from './prisma';
import { nextDay, type DateRange } from './range';

/**
 * Platforms surfaced in the dashboard. Historical rows from retired platforms
 * still live in the database; this whitelist keeps queries centrally filtered
 * so the UI only shows currently-supported engines.
 */
export const PLATFORM_WHITELIST = ['chatgpt'] as const;
export type ActivePlatform = typeof PLATFORM_WHITELIST[number];

/**
 * Resolve completed run IDs within a date range, only counting runs that have
 * at least one result on a whitelisted platform.
 */
export async function resolveRunsInRange(range: DateRange): Promise<number[]> {
  const runs = await prisma.aeoCrawlRun.findMany({
    where: {
      runAt: { gte: new Date(range.from), lt: nextDay(range.to) },
      status: 'completed',
      results: { some: { llmPlatform: { in: [...PLATFORM_WHITELIST] } } },
    },
    select: { id: true },
  });
  return runs.map(r => r.id);
}

/**
 * List of dates that have at least one completed run with active-platform data.
 */
export async function getAvailableDates(): Promise<{ date: string; runCount: number; runIds: number[] }[]> {
  const runs = await prisma.aeoCrawlRun.findMany({
    where: {
      status: 'completed',
      results: { some: { llmPlatform: { in: [...PLATFORM_WHITELIST] } } },
    },
    orderBy: { runAt: 'desc' },
  });

  const dateMap = new Map<string, number[]>();
  for (const r of runs) {
    const date = r.runAt.toISOString().slice(0, 10);
    const ids = dateMap.get(date) ?? [];
    ids.push(r.id);
    dateMap.set(date, ids);
  }

  return Array.from(dateMap.entries()).map(([date, runIds]) => ({
    date,
    runCount: runIds.length,
    runIds,
  }));
}
