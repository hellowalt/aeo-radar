import { prisma } from '../db/prisma.js';
import { brand } from '../config/brand.js';
import { execSync } from 'child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'fs';
import * as path from 'path';
import type { AnalysisResult } from '../types.js';

const TEMPLATE_PATH = path.resolve('prompts/analysis-template.md');

function buildAnalysisPrompt(platform: string, promptText: string, rawResponse: string): string {
  const template = readFileSync(TEMPLATE_PATH, 'utf-8');
  return template
    .replace(/{{platform}}/g, platform)
    .replace(/{{prompt_text}}/g, promptText)
    .replace(/{{raw_response_md}}/g, rawResponse)
    .replace(/{{brand_name}}/g, brand.name);
}

function runClaudeCLI(prompt: string): string {
  const tmpFile = `/tmp/aeo-analysis-prompt-${Date.now()}.txt`;
  writeFileSync(tmpFile, prompt);

  try {
    const result = execSync(`cat "${tmpFile}" | claude -p --output-format text`, {
      encoding: 'utf-8',
      timeout: 120000,
      maxBuffer: 10 * 1024 * 1024,
    });
    return result.trim();
  } finally {
    unlinkSync(tmpFile);
  }
}

function parseAnalysisJSON(raw: string): AnalysisResult | null {
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return JSON.parse(jsonMatch[0]);
  } catch {
    return null;
  }
}

export async function analyzeRun(runId: number): Promise<void> {
  const results = await prisma.aeoResult.findMany({
    where: {
      runId,
      status: 'success',
      rawResponseMd: { not: null },
      analysis: null,
    },
    include: { prompt: { include: { keyword: true } } },
  });

  console.log(`Analyzing ${results.length} results for run #${runId}`);

  for (const result of results) {
    console.log(`  Analyzing result #${result.id} [${result.llmPlatform}]...`);

    const prompt = buildAnalysisPrompt(
      result.llmPlatform,
      result.prompt.promptText,
      result.rawResponseMd!,
    );

    const rawOutput = runClaudeCLI(prompt);
    const analysis = parseAnalysisJSON(rawOutput);

    if (!analysis) {
      console.log(`    Failed to parse analysis JSON. Raw output:\n${rawOutput.substring(0, 200)}`);
      continue;
    }

    // competitors / referenced_domains / referenced_urls are String columns in SQLite,
    // so the arrays must be JSON-stringified before persisting.
    await prisma.aeoAnalysis.create({
      data: {
        resultId: result.id,
        brandMentioned: analysis.brand_mentioned,
        brandRank: analysis.brand_rank,
        brandDescription: analysis.brand_description,
        sentiment: analysis.sentiment,
        sentimentScore: analysis.sentiment_score,
        competitors: JSON.stringify(analysis.competitors),
        referencedDomains: JSON.stringify(analysis.referenced_domains),
        referencedUrls: JSON.stringify(analysis.referenced_urls ?? []),
        totalRecommendations: analysis.total_recommendations,
      },
    });

    console.log(`    Done: mentioned=${analysis.brand_mentioned}, rank=${analysis.brand_rank}, sentiment=${analysis.sentiment}`);
  }

  console.log(`Analysis complete for run #${runId}`);
}
