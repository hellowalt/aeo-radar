// web/src/app/api/keywords/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveRunsInRange, PLATFORM_WHITELIST } from '@/lib/queries';
import { computeDelta, computePreviousRange, defaultRange, type DateRange } from '@/lib/range';

interface PlatformStats {
  mentioned: number;
  total: number;
  rankSum: number;
  rankCount: number;
}
interface KeywordEntry {
  keyword: string;
  category: string;
  platforms: Record<string, PlatformStats>;
}

async function aggregateKeywords(range: DateRange): Promise<Map<string, KeywordEntry>> {
  const runIds = await resolveRunsInRange(range);
  const keywordMap = new Map<string, KeywordEntry>();

  if (runIds.length === 0) return keywordMap;

  const results = await prisma.aeoResult.findMany({
    where: {
      runId: { in: runIds },
      status: 'success',
      llmPlatform: { in: [...PLATFORM_WHITELIST] },
    },
    include: { analysis: true, prompt: { include: { keyword: true } } },
  });

  for (const r of results) {
    const kw = r.prompt.keyword.keyword;
    const cat = r.prompt.keyword.category;
    const platform = r.llmPlatform;

    if (!keywordMap.has(kw)) {
      keywordMap.set(kw, { keyword: kw, category: cat, platforms: {} });
    }
    const entry = keywordMap.get(kw)!;
    if (!entry.platforms[platform]) {
      entry.platforms[platform] = { mentioned: 0, total: 0, rankSum: 0, rankCount: 0 };
    }
    const ps = entry.platforms[platform];
    ps.total += 1;
    if (r.analysis?.brandMentioned) {
      ps.mentioned += 1;
      if (r.analysis.brandRank !== null) {
        ps.rankSum += r.analysis.brandRank;
        ps.rankCount += 1;
      }
    }
  }

  return keywordMap;
}

function rateOrZero(ps: PlatformStats | undefined): number {
  if (!ps || ps.total === 0) return 0;
  return Math.round((ps.mentioned / ps.total) * 10000) / 100;
}

function avgRankOrNull(ps: PlatformStats | undefined): number | null {
  if (!ps || ps.rankCount === 0) return null;
  return Math.round((ps.rankSum / ps.rankCount) * 100) / 100;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const fromParam = searchParams.get('from');
  const toParam = searchParams.get('to');
  const compare = searchParams.get('compare') !== 'false';

  const range: DateRange = fromParam && toParam ? { from: fromParam, to: toParam } : defaultRange();
  const previousRange = compare ? computePreviousRange(range) : null;

  const currentMap = await aggregateKeywords(range);
  const previousMap = previousRange ? await aggregateKeywords(previousRange) : null;

  // Union of keywords across both periods
  const allKeywords = new Set<string>([
    ...Array.from(currentMap.keys()),
    ...Array.from(previousMap?.keys() ?? []),
  ]);

  const data = Array.from(allKeywords).map(kw => {
    const curEntry = currentMap.get(kw);
    const prevEntry = previousMap?.get(kw);
    const category = curEntry?.category ?? prevEntry?.category ?? '';

    const platforms: Record<string, {
      mentionRate: { current: number; previous: number | null; delta: number | null; deltaPct: number | null };
      avgRank: { current: number | null; previous: number | null; delta: number | null; deltaPct: number | null };
    }> = {};

    for (const p of PLATFORM_WHITELIST) {
      const curPS = curEntry?.platforms[p];
      const prevPS = prevEntry?.platforms[p];
      const curRate = rateOrZero(curPS);
      const prevRate = previousMap ? rateOrZero(prevPS) : null;
      const curRank = avgRankOrNull(curPS);
      const prevRank = previousMap ? avgRankOrNull(prevPS) : null;
      const rateD = previousMap ? computeDelta(curRate, prevRate) : { delta: null, deltaPct: null };
      const rankD = previousMap ? computeDelta(curRank, prevRank) : { delta: null, deltaPct: null };
      platforms[p] = {
        mentionRate: { current: curRate, previous: prevRate, ...rateD },
        avgRank: { current: curRank, previous: prevRank, ...rankD },
      };
    }

    return { keyword: kw, category, platforms };
  });

  // sample size = total successful queries across all keywords/platforms in range
  const sampleCurrent = Array.from(currentMap.values()).reduce(
    (s, e) => s + Object.values(e.platforms).reduce((s2, ps) => s2 + ps.total, 0),
    0,
  );
  const samplePrevious = previousMap
    ? Array.from(previousMap.values()).reduce(
        (s, e) => s + Object.values(e.platforms).reduce((s2, ps) => s2 + ps.total, 0),
        0,
      )
    : null;

  return NextResponse.json({
    range,
    previous: previousRange,
    sampleSize: { current: sampleCurrent, previous: samplePrevious },
    data,
  });
}
