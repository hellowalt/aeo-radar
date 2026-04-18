// web/src/app/api/trends/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveRunsInRange, PLATFORM_WHITELIST } from '@/lib/queries';
import { defaultRange, type DateRange } from '@/lib/range';
import dayjs from 'dayjs';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const fromParam = searchParams.get('from');
  const toParam = searchParams.get('to');

  const range: DateRange = fromParam && toParam ? { from: fromParam, to: toParam } : defaultRange();

  const runIds = await resolveRunsInRange(range);
  if (runIds.length === 0) {
    // Return one empty point per day in range
    const points = [];
    let cursor = dayjs(range.from);
    const end = dayjs(range.to);
    while (cursor.isBefore(end) || cursor.isSame(end, 'day')) {
      points.push({
        date: cursor.format('YYYY-MM-DD'),
        platforms: Object.fromEntries(PLATFORM_WHITELIST.map(p => [p, 0])),
        overall: 0,
        avgRankByPlatform: Object.fromEntries(PLATFORM_WHITELIST.map(p => [p, null])),
        rankScoreByPlatform: Object.fromEntries(PLATFORM_WHITELIST.map(p => [p, null])),
        sampleSize: 0,
      });
      cursor = cursor.add(1, 'day');
    }
    return NextResponse.json({ range, previous: null, sampleSize: { current: 0, previous: null }, data: points });
  }

  const runs = await prisma.aeoCrawlRun.findMany({
    where: { id: { in: runIds } },
    select: { id: true, runAt: true },
  });

  // Map runId → dateString
  const runDateMap = new Map<number, string>();
  for (const r of runs) {
    runDateMap.set(r.id, dayjs(r.runAt).format('YYYY-MM-DD'));
  }

  const results = await prisma.aeoResult.findMany({
    where: {
      runId: { in: runIds },
      status: 'success',
      llmPlatform: { in: [...PLATFORM_WHITELIST] },
    },
    include: { analysis: true },
  });

  // Aggregate by (date, platform). Track rank sum/count per platform so
  // each platform gets its own daily avg rank.
  type PlatformBucket = { total: number; mentioned: number; rankSum: number; rankCount: number };
  type DayAggregate = {
    platforms: Record<string, PlatformBucket>;
    total: number;
    mentioned: number;
  };
  const dayMap = new Map<string, DayAggregate>();

  for (const r of results) {
    const date = runDateMap.get(r.runId);
    if (!date) continue;
    if (!dayMap.has(date)) {
      dayMap.set(date, {
        platforms: Object.fromEntries(
          PLATFORM_WHITELIST.map(p => [p, { total: 0, mentioned: 0, rankSum: 0, rankCount: 0 }]),
        ),
        total: 0,
        mentioned: 0,
      });
    }
    const day = dayMap.get(date)!;
    day.total += 1;
    const ps = day.platforms[r.llmPlatform];
    ps.total += 1;
    if (r.analysis?.brandMentioned) {
      day.mentioned += 1;
      ps.mentioned += 1;
      if (typeof r.analysis.brandRank === 'number') {
        ps.rankSum += r.analysis.brandRank;
        ps.rankCount += 1;
      }
    }
  }

  // Build a continuous per-day series (fill missing days with zeroes).
  // For each platform with mentions on a given day we emit both the raw
  // avg rank and a derived rankScore = round(100 / rank). The score lets
  // the chart plot rank on the same 0-100 axis as mention rate so visual
  // direction is consistent (higher = better everywhere). The raw rank is
  // still emitted for tooltip display.
  const data: Array<{
    date: string;
    platforms: Record<string, number>;
    overall: number;
    avgRankByPlatform: Record<string, number | null>;
    rankScoreByPlatform: Record<string, number | null>;
    sampleSize: number;
  }> = [];
  let cursor = dayjs(range.from);
  const end = dayjs(range.to);
  while (cursor.isBefore(end) || cursor.isSame(end, 'day')) {
    const dateStr = cursor.format('YYYY-MM-DD');
    const day = dayMap.get(dateStr);
    const platforms: Record<string, number> = {};
    const avgRankByPlatform: Record<string, number | null> = {};
    const rankScoreByPlatform: Record<string, number | null> = {};
    for (const p of PLATFORM_WHITELIST) {
      const ps = day?.platforms[p];
      platforms[p] = ps && ps.total > 0
        ? Math.round((ps.mentioned / ps.total) * 10000) / 100
        : 0;
      const avgRank = ps && ps.rankCount > 0
        ? Math.round((ps.rankSum / ps.rankCount) * 10) / 10
        : null;
      avgRankByPlatform[p] = avgRank;
      rankScoreByPlatform[p] = avgRank !== null && avgRank > 0
        ? Math.round(100 / avgRank)
        : null;
    }
    const overall = day && day.total > 0
      ? Math.round((day.mentioned / day.total) * 10000) / 100
      : 0;
    data.push({
      date: dateStr,
      platforms,
      overall,
      avgRankByPlatform,
      rankScoreByPlatform,
      sampleSize: day?.total ?? 0,
    });
    cursor = cursor.add(1, 'day');
  }

  return NextResponse.json({
    range,
    previous: null, // trends don't need a comparison window — the chart itself shows change over time
    sampleSize: { current: results.length, previous: null },
    data,
  });
}
