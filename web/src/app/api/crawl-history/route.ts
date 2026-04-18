import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const runs = await prisma.aeoCrawlRun.findMany({
    orderBy: { runAt: 'desc' },
    include: {
      results: {
        select: { llmPlatform: true, status: true },
      },
    },
  });

  const data = runs.map(run => {
    // Group results by platform
    const platformStats: Record<string, { success: number; failed: number }> = {};
    for (const r of run.results) {
      if (!platformStats[r.llmPlatform]) {
        platformStats[r.llmPlatform] = { success: 0, failed: 0 };
      }
      if (r.status === 'success') {
        platformStats[r.llmPlatform].success += 1;
      } else {
        platformStats[r.llmPlatform].failed += 1;
      }
    }

    return {
      id: run.id,
      runAt: run.runAt,
      status: run.status,
      totalQueries: run.totalQueries,
      completedQueries: run.completedQueries,
      failedQueries: run.failedQueries,
      platforms: platformStats,
    };
  });

  return NextResponse.json(data);
}
