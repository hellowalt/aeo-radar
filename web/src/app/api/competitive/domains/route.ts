// web/src/app/api/competitive/domains/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveRunsInRange, PLATFORM_WHITELIST } from '@/lib/queries';
import { computeDelta, computePreviousRange, defaultRange, type DateRange } from '@/lib/range';

interface DomainAggregate {
  count: number;
  contexts: string[];
}

async function aggregateDomains(range: DateRange): Promise<Map<string, DomainAggregate>> {
  const runIds = await resolveRunsInRange(range);
  const map = new Map<string, DomainAggregate>();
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
    if (!r.analysis) continue;
    try {
      const domains = JSON.parse(r.analysis.referencedDomains) as Array<{ domain: string; context: string }>;
      for (const d of domains) {
        if (!d.domain) continue;
        const existing = map.get(d.domain) ?? { count: 0, contexts: [] };
        existing.count += 1;
        if (d.context) existing.contexts.push(d.context);
        map.set(d.domain, existing);
      }
    } catch {
      // skip malformed JSON
    }
  }
  return map;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const fromParam = searchParams.get('from');
  const toParam = searchParams.get('to');
  const compare = searchParams.get('compare') !== 'false';

  const range: DateRange = fromParam && toParam ? { from: fromParam, to: toParam } : defaultRange();
  const previousRange = compare ? computePreviousRange(range) : null;

  const currentMap = await aggregateDomains(range);
  const previousMap = previousRange ? await aggregateDomains(previousRange) : null;

  // Spec Q4 answer A: only include domains that appear in the current window (current count > 0)
  const data = Array.from(currentMap.entries())
    .map(([domain, cur]) => {
      const prev = previousMap?.get(domain);
      const prevCount = previousMap ? (prev?.count ?? 0) : null;
      const isNew = previousMap ? !prev : false;
      const d = previousMap ? computeDelta(cur.count, prevCount) : { delta: null, deltaPct: null };
      return {
        domain,
        count: { current: cur.count, previous: prevCount, ...d },
        contexts: cur.contexts,
        isNew,
      };
    })
    .sort((a, b) => b.count.current - a.count.current);

  const sampleCurrent = Array.from(currentMap.values()).reduce((s, d) => s + d.count, 0);
  const samplePrevious = previousMap
    ? Array.from(previousMap.values()).reduce((s, d) => s + d.count, 0)
    : null;

  return NextResponse.json({
    range,
    previous: previousRange,
    sampleSize: { current: sampleCurrent, previous: samplePrevious },
    data,
  });
}
