// web/src/app/api/competitive/competitors/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveRunsInRange, PLATFORM_WHITELIST } from '@/lib/queries';
import { computeDelta, computePreviousRange, defaultRange, type DateRange } from '@/lib/range';

interface CompetitorAggregate {
  ranks: number[];
  categories: Set<string>;
  mentionCount: number;
}

async function aggregateCompetitors(range: DateRange): Promise<Map<string, CompetitorAggregate>> {
  const runIds = await resolveRunsInRange(range);
  const map = new Map<string, CompetitorAggregate>();
  if (runIds.length === 0) return map;

  const results = await prisma.aeoResult.findMany({
    where: {
      runId: { in: runIds },
      status: 'success',
      llmPlatform: { in: [...PLATFORM_WHITELIST] },
    },
    include: { analysis: true, prompt: { include: { keyword: true } } },
  });

  for (const r of results) {
    if (!r.analysis) continue;
    const category = r.prompt?.keyword?.keyword ?? '';
    try {
      const competitors = JSON.parse(r.analysis.competitors) as Array<{ name: string; rank: number | null; description: string }>;
      for (const c of competitors) {
        if (!c.name) continue;
        const existing = map.get(c.name) ?? { ranks: [], categories: new Set<string>(), mentionCount: 0 };
        existing.mentionCount += 1;
        if (c.rank !== null && c.rank !== undefined) existing.ranks.push(c.rank);
        if (category) existing.categories.add(category);
        map.set(c.name, existing);
      }
    } catch {
      // skip malformed JSON
    }
  }
  return map;
}

function avgRank(agg: CompetitorAggregate): number | null {
  if (agg.ranks.length === 0) return null;
  return Math.round((agg.ranks.reduce((s, r) => s + r, 0) / agg.ranks.length) * 100) / 100;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const fromParam = searchParams.get('from');
  const toParam = searchParams.get('to');
  const compare = searchParams.get('compare') !== 'false';

  const range: DateRange = fromParam && toParam ? { from: fromParam, to: toParam } : defaultRange();
  const previousRange = compare ? computePreviousRange(range) : null;

  const currentMap = await aggregateCompetitors(range);
  const previousMap = previousRange ? await aggregateCompetitors(previousRange) : null;

  const data = Array.from(currentMap.entries())
    .map(([name, cur]) => {
      const prev = previousMap?.get(name);
      const isNew = previousMap ? !prev : false;
      const curRank = avgRank(cur);
      const prevRank = previousMap && prev ? avgRank(prev) : null;
      const mentionDelta = previousMap
        ? computeDelta(cur.mentionCount, prev?.mentionCount ?? 0)
        : { delta: null, deltaPct: null };
      const rankDelta = previousMap ? computeDelta(curRank, prevRank) : { delta: null, deltaPct: null };
      return {
        name,
        mentionCount: {
          current: cur.mentionCount,
          previous: previousMap ? (prev?.mentionCount ?? 0) : null,
          ...mentionDelta,
        },
        avgRank: { current: curRank, previous: prevRank, ...rankDelta },
        categories: Array.from(cur.categories),
        isNew,
      };
    })
    .sort((a, b) => b.mentionCount.current - a.mentionCount.current);

  const sampleCurrent = Array.from(currentMap.values()).reduce((s, c) => s + c.mentionCount, 0);
  const samplePrevious = previousMap
    ? Array.from(previousMap.values()).reduce((s, c) => s + c.mentionCount, 0)
    : null;

  return NextResponse.json({
    range,
    previous: previousRange,
    sampleSize: { current: sampleCurrent, previous: samplePrevious },
    data,
  });
}
