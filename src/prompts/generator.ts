import { prisma } from '../db/prisma.js';
import { brand } from '../config/brand.js';
import { execSync } from 'child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'fs';
import * as path from 'path';

export async function seedKeywordsAndPrompts(): Promise<void> {
  const templatePath = path.resolve('prompts/generator-template.md');
  const template = readFileSync(templatePath, 'utf-8');

  for (const kw of brand.keywords) {
    let keyword = await prisma.aeoKeyword.findFirst({
      where: { keyword: kw.keyword },
    });

    if (!keyword) {
      keyword = await prisma.aeoKeyword.create({
        data: { keyword: kw.keyword, category: kw.category },
      });
      console.log(`Created keyword: ${kw.keyword}`);
    } else {
      console.log(`Keyword exists: ${kw.keyword}`);
    }

    const existingCount = await prisma.aeoPrompt.count({
      where: { keywordId: keyword.id },
    });

    if (existingCount > 0) {
      console.log(`  Prompts already exist (${existingCount}), skipping.`);
      continue;
    }

    const prompt = template
      .replace('{{keyword}}', kw.keyword)
      .replace('{{brand_name}}', brand.name)
      .replace('{{brand_description}}', brand.description)
      .replace('{{target_market}}', brand.targetMarket);
    const tmpFile = `/tmp/aeo-gen-prompt-${Date.now()}.txt`;
    writeFileSync(tmpFile, prompt);

    try {
      const raw = execSync(`cat "${tmpFile}" | claude -p --output-format text`, {
        encoding: 'utf-8',
        timeout: 60000,
      });
      unlinkSync(tmpFile);

      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.log(`  Failed to parse prompts for ${kw.keyword}`);
        continue;
      }

      const prompts: Array<{ intent_type: string; prompt_text: string }> = JSON.parse(jsonMatch[0]);

      for (const p of prompts) {
        await prisma.aeoPrompt.create({
          data: {
            keywordId: keyword.id,
            promptText: p.prompt_text,
            intentType: p.intent_type,
          },
        });
      }

      console.log(`  Generated ${prompts.length} prompts for "${kw.keyword}"`);
    } catch (error) {
      console.error(`  Error generating prompts for ${kw.keyword}:`, error);
      try { unlinkSync(tmpFile); } catch {}
    }
  }

  console.log('\nDone! Review prompts in the database.');
}
