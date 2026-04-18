// web/src/app/api/platforms/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveRunsInRange, PLATFORM_WHITELIST } from '@/lib/queries';
import { computeDelta, computePreviousRange, defaultRange, type DateRange } from '@/lib/range';

interface PlatformAggregate {
  platform: string;
  total: number;
  mentioned: number;
  rankSum: number;
  rankCount: number;
  positiveCount: number;
}

async function aggregatePlatforms(range: DateRange): Promise<Map<string, PlatformAggregate>> {
  const runIds = await resolveRunsInRange(range);
  const map = new Map<string, PlatformAggregate>();

  // Initialise all whitelisted platforms so missing ones still appear with zeroes.
  for (const p of PLATFORM_WHITELIST) {
    map.set(p, { platform: p, total: 0, mentioned: 0, rankSum: 0, rankCount: 0, positiveCount: 0 });
  }

  if (runIds.length === 0) return map;

  const results = await prisma.aeoResult.findMany({
    where: {
      runId: { in: runIds },
      status: 'success',
      llmPlatform: { in: [...PLATFORM_WHITELIST] },
    },
    include: { analysis: true },
  });

  for (const r of results) {
    const entry = map.get(r.llmPlatform);
    if (!entry) continue;
    entry.total += 1;
    if (r.analysis?.brandMentioned) {
      entry.mentioned += 1;
      if (r.analysis.sentiment === 'positive') entry.positiveCount += 1;
      if (r.analysis.brandRank !== null) {
        entry.rankSum += r.analysis.brandRank;
        entry.rankCount += 1;
      }
    }
  }

  return map;
}

interface PlatformMetricSnapshot {
  mentionRate: number;
  avgRank: number | null;
  positiveRate: number;
  sampleSize: number;
}

function computeSnapshot(agg: PlatformAggregate): PlatformMetricSnapshot {
  return {
    mentionRate: agg.total > 0 ? Math.round((agg.mentioned / agg.total) * 10000) / 100 : 0,
    avgRank: agg.rankCount > 0 ? Math.round((agg.rankSum / agg.rankCount) * 100) / 100 : null,
    positiveRate: agg.mentioned > 0 ? Math.round((agg.positiveCount / agg.mentioned) * 10000) / 100 : 0,
    sampleSize: agg.total,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const fromParam = searchParams.get('from');
  const toParam = searchParams.get('to');
  const compare = searchParams.get('compare') !== 'false';

  const range: DateRange = fromParam && toParam ? { from: fromParam, to: toParam } : defaultRange();
  const previousRange = compare ? computePreviousRange(range) : null;

  const currentMap = await aggregatePlatforms(range);
  const previousMap = previousRange ? await aggregatePlatforms(previousRange) : null;

  const data = [...PLATFORM_WHITELIST].map(platform => {
    const cur = computeSnapshot(currentMap.get(platform)!);
    const prev = previousMap ? computeSnapshot(previousMap.get(platform)!) : null;
    const mr = compare && prev ? computeDelta(cur.mentionRate, prev.mentionRate) : { delta: null, deltaPct: null };
    const ar = compare && prev ? computeDelta(cur.avgRank, prev.avgRank) : { delta: null, deltaPct: null };
    const pr = compare && prev ? computeDelta(cur.positiveRate, prev.positiveRate) : { delta: null, deltaPct: null };
    return {
      platform,
      mentionRate: { current: cur.mentionRate, previous: prev?.mentionRate ?? null, ...mr },
      avgRank: { current: cur.avgRank, previous: prev?.avgRank ?? null, ...ar },
      positiveRate: { current: cur.positiveRate, previous: prev?.positiveRate ?? null, ...pr },
    };
  });

  const totalCurrentSampleSize = data.reduce((s, p) => s + (currentMap.get(p.platform)!.total), 0);
  const totalPreviousSampleSize = previousMap
    ? data.reduce((s, p) => s + previousMap.get(p.platform)!.total, 0)
    : null;

  return NextResponse.json({
    range,
    previous: previousRange,
    sampleSize: { current: totalCurrentSampleSize, previous: totalPreviousSampleSize },
    data,
  });
}
