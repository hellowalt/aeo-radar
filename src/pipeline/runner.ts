import { prisma } from '../db/prisma.js';
import { ChatGPTCrawler } from '../crawlers/chatgpt.js';
import { BaseCrawler } from '../crawlers/base.js';
import type { LLMPlatform } from '../types.js';

const STUCK_RUN_THRESHOLD_MIN = 30;

function createCrawler(platform: LLMPlatform, headless: boolean): BaseCrawler {
  const config = { headless };
  switch (platform) {
    case 'chatgpt': return new ChatGPTCrawler(config);
  }
}

/**
 * Recover runs stuck in 'running' past the threshold — a previous invocation
 * was killed before it could close the row (process kill, sleep, crash).
 */
async function cleanupStuckRuns(): Promise<void> {
  const cutoff = new Date(Date.now() - STUCK_RUN_THRESHOLD_MIN * 60 * 1000);
  const stuck = await prisma.aeoCrawlRun.updateMany({
    where: { status: 'running', runAt: { lt: cutoff } },
    data: { status: 'failed' },
  });
  if (stuck.count > 0) {
    console.log(`Recovered ${stuck.count} stuck run(s) from previous interrupted invocations.`);
  }
}

export async function runCrawl(options: {
  platforms?: LLMPlatform[];
  headless?: boolean;
} = {}): Promise<number> {
  const platforms = options.platforms ?? ['chatgpt'];
  const headless = options.headless ?? true;

  await cleanupStuckRuns();

  const prompts = await prisma.aeoPrompt.findMany({
    where: { isActive: true, keyword: { isActive: true } },
    include: { keyword: true },
  });

  if (prompts.length === 0) {
    console.log('No active prompts found. Run seed first.');
    return 0;
  }

  const totalQueries = prompts.length * platforms.length;

  const run = await prisma.aeoCrawlRun.create({
    data: { totalQueries },
  });

  console.log(`\nCrawl run #${run.id}: ${totalQueries} queries (${prompts.length} prompts x ${platforms.length} platforms)`);
  if (!headless) {
    console.log('Running in visible mode — debug only.\n');
  }

  let completed = 0;
  let failed = 0;

  for (const platform of platforms) {
    console.log(`\n--- ${platform.toUpperCase()} ---`);
    const crawler = createCrawler(platform, headless);
    try {
      await crawler.init();

      for (const prompt of prompts) {
        const result = await prisma.aeoResult.create({
          data: {
            runId: run.id,
            promptId: prompt.id,
            llmPlatform: platform,
            status: 'running',
          },
        });

        process.stdout.write(`  [${platform}] "${prompt.promptText.substring(0, 50)}..." → `);

        const crawlResult = await crawler.crawl(prompt.promptText, run.id, result.id);

        await prisma.aeoResult.update({
          where: { id: result.id },
          data: {
            rawResponseMd: crawlResult.rawResponseMd,
            screenshotPath: crawlResult.screenshotPath,
            status: crawlResult.status,
            errorMessage: crawlResult.errorMessage,
          },
        });

        if (crawlResult.status === 'success') {
          completed++;
          if (crawlResult.rawResponseMd) {
            const { mkdir, writeFile } = await import('fs/promises');
            const mdDir = `data/responses/${run.id}`;
            await mkdir(mdDir, { recursive: true });
            await writeFile(`${mdDir}/${result.id}_${platform}.md`, crawlResult.rawResponseMd);
          }
          console.log('OK');
        } else {
          failed++;
          console.log(`FAILED: ${crawlResult.errorMessage?.substring(0, 80)}`);
        }

        await prisma.aeoCrawlRun.update({
          where: { id: run.id },
          data: { completedQueries: completed, failedQueries: failed },
        });
      }
    } finally {
      // Always close context + release profile lock (even on crawl/init errors).
      await crawler.close();
    }
  }

  await prisma.aeoCrawlRun.update({
    where: { id: run.id },
    data: { status: failed === totalQueries ? 'failed' : 'completed' },
  });

  console.log(`\nCrawl run #${run.id} complete: ${completed} success, ${failed} failed`);
  return run.id;
}
