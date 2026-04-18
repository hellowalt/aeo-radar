// scripts/backfill-urls.ts
// Re-extract `referenced_urls` for a given runId and patch it into the existing
// aeo_analysis rows without touching other fields. Useful when the prompt for
// URL extraction changes and you want to backfill old runs.
//
// Usage: npx tsx scripts/backfill-urls.ts <runId>

import { prisma } from '../src/db/prisma.js';
import { execSync } from 'child_process';
import { writeFileSync, unlinkSync } from 'fs';

const PROMPT_TEMPLATE = `You are an AEO analysis assistant. Below is an LLM's answer to a user question:

{{raw}}

---
Extract every **full URL** (starting with https:// or http://). Skip bare-domain references (no path).

Output raw JSON array (no markdown fences):
[{"url": "https://...", "title": "page title or null", "context": "one-sentence note on why the URL was cited"}]

If there are no full URLs, output [].`;

function runClaudeCLI(prompt: string): string {
  const tmpFile = `/tmp/aeo-backfill-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`;
  writeFileSync(tmpFile, prompt);
  try {
    return execSync(`cat "${tmpFile}" | claude -p --output-format text`, {
      encoding: 'utf-8',
      timeout: 120000,
      maxBuffer: 10 * 1024 * 1024,
    }).trim();
  } finally {
    try { unlinkSync(tmpFile); } catch {}
  }
}

function parseJSON(raw: string): unknown[] | null {
  try {
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function main() {
  const runId = Number(process.argv[2]);
  if (!runId || Number.isNaN(runId)) {
    console.error('Usage: npx tsx scripts/backfill-urls.ts <runId>');
    process.exit(1);
  }

  const results = await prisma.aeoResult.findMany({
    where: { runId, status: 'success', rawResponseMd: { not: null } },
    include: { analysis: true },
  });

  console.log(`Backfilling ${results.length} results for run #${runId}`);

  let ok = 0;
  let skip = 0;
  let fail = 0;

  for (const r of results) {
    if (!r.analysis) {
      console.log(`  [skip] result #${r.id} — no analysis row yet`);
      skip++;
      continue;
    }
    console.log(`  Analyzing result #${r.id} [${r.llmPlatform}]...`);
    const prompt = PROMPT_TEMPLATE.replace('{{raw}}', r.rawResponseMd!);
    const raw = runClaudeCLI(prompt);
    const urls = parseJSON(raw);
    if (!urls) {
      console.log(`    [fail] parse error. raw=${raw.substring(0, 150)}`);
      fail++;
      continue;
    }
    await prisma.aeoAnalysis.update({
      where: { id: r.analysis.id },
      data: { referencedUrls: JSON.stringify(urls) },
    });
    console.log(`    [ok] ${urls.length} URL(s)`);
    ok++;
  }

  console.log(`\nBackfill complete for run #${runId}`);
  console.log(`  ok=${ok}  skip=${skip}  fail=${fail}`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
