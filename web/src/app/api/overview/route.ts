// web/src/app/api/overview/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveRunsInRange, PLATFORM_WHITELIST } from '@/lib/queries';
import { computeDelta, computePreviousRange, defaultRange, type DateRange } from '@/lib/range';

interface OverviewMetrics {
  mentionRate: number;
  avgRank: number | null;
  positiveRate: number;
  sampleSize: number;
}

async function aggregateOverview(range: DateRange): Promise<OverviewMetrics> {
  const runIds = await resolveRunsInRange(range);
  if (runIds.length === 0) {
    return { mentionRate: 0, avgRank: null, positiveRate: 0, sampleSize: 0 };
  }

  const results = await prisma.aeoResult.findMany({
    where: {
      runId: { in: runIds },
      status: 'success',
      llmPlatform: { in: [...PLATFORM_WHITELIST] },
    },
    include: { analysis: true },
  });

  const total = results.length;
  const withAnalysis = results.filter(r => r.analysis !== null);
  const mentionedCount = withAnalysis.filter(r => r.analysis!.brandMentioned).length;
  const mentionRate = total > 0 ? (mentionedCount / total) * 100 : 0;

  const rankedResults = withAnalysis.filter(
    r => r.analysis!.brandMentioned && r.analysis!.brandRank !== null,
  );
  const avgRank =
    rankedResults.length > 0
      ? rankedResults.reduce((sum, r) => sum + r.analysis!.brandRank!, 0) / rankedResults.length
      : null;

  const positiveCount = withAnalysis.filter(
    r => r.analysis!.brandMentioned && r.analysis!.sentiment === 'positive',
  ).length;
  const positiveRate = mentionedCount > 0 ? (positiveCount / mentionedCount) * 100 : 0;

  return {
    mentionRate: Math.round(mentionRate * 100) / 100,
    avgRank: avgRank !== null ? Math.round(avgRank * 100) / 100 : null,
    positiveRate: Math.round(positiveRate * 100) / 100,
    sampleSize: total,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const fromParam = searchParams.get('from');
  const toParam = searchParams.get('to');
  const compare = searchParams.get('compare') !== 'false'; // default true

  const range: DateRange = fromParam && toParam
    ? { from: fromParam, to: toParam }
    : defaultRange();

  const current = await aggregateOverview(range);
  const previous = compare ? await aggregateOverview(computePreviousRange(range)) : null;

  const mentionRateDelta = compare
    ? computeDelta(current.mentionRate, previous!.mentionRate)
    : { delta: null, deltaPct: null };
  const avgRankDelta = compare
    ? computeDelta(current.avgRank, previous!.avgRank)
    : { delta: null, deltaPct: null };
  const positiveRateDelta = compare
    ? computeDelta(current.positiveRate, previous!.positiveRate)
    : { delta: null, deltaPct: null };

  return NextResponse.json({
    range,
    previous: compare ? computePreviousRange(range) : null,
    sampleSize: { current: current.sampleSize, previous: compare ? previous!.sampleSize : null },
    data: {
      mentionRate: {
        current: current.mentionRate,
        previous: compare ? previous!.mentionRate : null,
        delta: mentionRateDelta.delta,
        deltaPct: mentionRateDelta.deltaPct,
      },
      avgRank: {
        current: current.avgRank,
        previous: compare ? previous!.avgRank : null,
        delta: avgRankDelta.delta,
        deltaPct: avgRankDelta.deltaPct,
      },
      positiveRate: {
        current: current.positiveRate,
        previous: compare ? previous!.positiveRate : null,
        delta: positiveRateDelta.delta,
        deltaPct: positiveRateDelta.deltaPct,
      },
    },
  });
}
