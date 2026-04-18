import { runCrawl } from './pipeline/runner.js';
import { analyzeRun } from './pipeline/analyzer.js';
import type { LLMPlatform } from './types.js';

const command = process.argv[2];

switch (command) {
  case 'run': {
    const platformArg = process.argv[3];
    const platforms = platformArg && !platformArg.startsWith('--')
      ? platformArg.split(',') as LLMPlatform[]
      : undefined;
    const headless = !process.argv.includes('--visible');
    const runId = await runCrawl({ platforms, headless });
    if (runId > 0) {
      console.log('\nStarting analysis...');
      await analyzeRun(runId);
    }
    break;
  }
  case 'analyze': {
    const runId = parseInt(process.argv[3]);
    if (isNaN(runId)) {
      console.error('Usage: tsx src/cli.ts analyze <runId>');
      process.exit(1);
    }
    await analyzeRun(runId);
    break;
  }
  case 'seed':
  case 'generate-prompts': {
    const { seedKeywordsAndPrompts } = await import('./prompts/generator.js');
    await seedKeywordsAndPrompts();
    break;
  }
  default:
    console.log(`
AEO Radar CLI

Usage:
  tsx src/cli.ts run                              Run crawl on ChatGPT (default platform)
  tsx src/cli.ts run chatgpt                      Explicit platform selection
  tsx src/cli.ts run chatgpt --visible            Visible browser (debug only; default is headless)
  tsx src/cli.ts analyze <runId>                  Re-run analysis for a crawl run
  tsx src/cli.ts seed                             Seed keywords and prompts to DB
    `);
}

process.exit(0);
