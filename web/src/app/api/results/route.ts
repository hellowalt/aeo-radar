// web/src/app/api/results/route.ts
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
    return NextResponse.json({
      range,
      previous: null,
      sampleSize: { current: 0, previous: null },
      data: [],
    });
  }

  // Need run.runAt to populate the date field per result
  const runs = await prisma.aeoCrawlRun.findMany({
    where: { id: { in: runIds } },
    select: { id: true, runAt: true },
  });
  const runDateMap = new Map<number, string>();
  for (const r of runs) {
    runDateMap.set(r.id, dayjs(r.runAt).format('YYYY-MM-DD'));
  }

  const results = await prisma.aeoResult.findMany({
    where: {
      runId: { in: runIds },
      llmPlatform: { in: [...PLATFORM_WHITELIST] },
    },
    include: { analysis: true, prompt: { include: { keyword: true } } },
    orderBy: [{ id: 'desc' }],
  });

  const data = results.map(r => ({
    id: r.id,
    date: runDateMap.get(r.runId) ?? '',
    promptText: r.prompt.promptText,
    keyword: r.prompt.keyword.keyword,
    platform: r.llmPlatform,
    status: r.status,
    mentioned: r.analysis?.brandMentioned ?? null,
    rank: r.analysis?.brandRank ?? null,
    sentiment: r.analysis?.sentiment ?? null,
    responseText: r.rawResponseMd ?? null,
    screenshotPath: r.screenshotPath ?? null,
  }));

  return NextResponse.json({
    range,
    previous: null,
    sampleSize: { current: data.length, previous: null },
    data,
  });
}
